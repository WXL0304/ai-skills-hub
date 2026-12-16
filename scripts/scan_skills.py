"""Read-only scan of the configured sources into the private raw inventory.

Only folders listed in <private>/config.json are visited. Nothing is moved, edited or deleted;
an asset that disappears is marked "archived" in the inventory.

Usage: python scripts/scan_skills.py
"""
import ast
import datetime as dt
import os
import re
import stat
from pathlib import Path

from common import UNKNOWN, frontmatter, load, private_dir, save_if_changed, sha, slug, utf8_stdout

PREFIX = {"Skill": "skill", "Command": "cmd", "Agent": "agent", "MCP": "mcp",
          "Hook": "hook", "Script": "script", "Prompt Template": "prompt", "Workflow": "wf"}


def expand(p):
    return Path(os.path.expandvars(os.path.expanduser(p)))


def is_link(path):
    """True for symlinks and Windows junctions, which os.walk would otherwise follow."""
    info = os.lstat(path)
    return stat.S_ISLNK(info.st_mode) or getattr(info, "st_reparse_tag", 0) == getattr(stat, "IO_REPARSE_TAG_MOUNT_POINT", -1)


def walk(root, excluded):
    for folder, dirs, files in os.walk(root):
        dirs[:] = sorted(d for d in dirs if d.lower() not in excluded and not is_link(os.path.join(folder, d)))
        for f in sorted(files):
            yield Path(folder) / f


def script_summary(path, text):
    if path.suffix == ".py":
        try:
            doc = ast.get_docstring(ast.parse(text)) or ""
        except SyntaxError:
            doc = ""
        return doc.strip().split("\n")[0] or UNKNOWN
    for line in text.splitlines()[:5]:
        m = re.match(r"^\s*(?:#|::|REM)\s*(\S.*)$", line, re.I)
        if m and not line.startswith("#!"):
            return m.group(1).strip()
    return UNKNOWN


def installed(folder):
    """Skills sit one level down, or under synced/. A linked skill folder is read but never walked."""
    return sorted(p for pattern in ("*/SKILL.md", "synced/*/SKILL.md") for p in folder.glob(pattern))


def from_file(path, asset_type, scope, source):
    path = Path(os.path.realpath(path))  # a linked skill keeps the ID of its real folder
    raw = path.read_bytes()
    text = raw.decode("utf-8-sig", errors="replace")
    meta = frontmatter(text) if path.suffix == ".md" else {}
    if asset_type in ("Script", "Prompt Template"):
        name, description = path.name, script_summary(path, text)
    else:
        name = meta.get("name") or (path.parent.name if path.name == "SKILL.md" else path.stem)
        description = meta.get("description") or UNKNOWN
    nested = re.search(r"\bversion:\s*[\"']?([\w.]+)", meta.get("metadata", ""))
    return {"key": "file:" + path.as_posix(), "name": name, "asset_type": asset_type,
            "description": description, "scope": scope, "source": source,
            "version": meta.get("version") or (nested.group(1) if nested else UNKNOWN), "license": meta.get("license") or UNKNOWN,
            "last_updated": dt.date.fromtimestamp(path.stat().st_mtime).isoformat(),
            "path": str(path), "hash": sha(raw), "evidence": "file"}


def scan(config, private):
    found, limits = [], []
    excluded = {d.lower() for d in config.get("exclude_dirs", [])}
    for src in config.get("claude_dirs", []):
        base = expand(src["path"])
        for sub, kind in (("skills", "Skill"), ("plugins", "Skill"), ("commands", "Command"), ("agents", "Agent")):
            folder = base / sub
            if not folder.is_dir():
                limits.append(f"{src['path']}/{sub}: not present")
                continue
            scope = "Plugin" if sub == "plugins" else src["scope"]
            for p in installed(folder) if sub == "skills" else walk(folder, excluded):
                if (p.name == "SKILL.md") if kind == "Skill" else (p.suffix == ".md"):
                    found.append(from_file(p, kind, scope, "Third-Party" if sub == "plugins" else "Custom"))
    for src in config.get("skill_dirs", []):
        for p in installed(expand(src["path"])):
            if p.parent.name not in src.get("skip", []):
                found.append(from_file(p, "Skill", src["scope"], "Custom"))
    for src in config.get("workspaces", []):
        base = expand(src["path"])
        if not base.is_dir():
            limits.append(f"{src['path']}: not accessible")
            continue
        for p in walk(base, excluded):
            parts = p.as_posix()
            if p.name == "SKILL.md":
                found.append(from_file(p, "Skill", "Project", "Custom"))
            elif p.suffix == ".md" and "/.claude/commands/" in parts:
                found.append(from_file(p, "Command", "Project", "Custom"))
            elif p.suffix == ".md" and "/.claude/agents/" in parts:
                found.append(from_file(p, "Agent", "Project", "Custom"))
    for src in config.get("script_dirs", []):
        base = expand(src["path"])
        if not base.is_dir():
            limits.append(f"{src['path']}: not accessible")
            continue
        for p in sorted(base.iterdir()):
            if p.suffix in (".py", ".ps1", ".sh", ".bat"):
                kind = "Prompt Template" if p.name.startswith("prompts_") else "Script"
                found.append(from_file(p, kind, "Project", "Custom"))
    # Assets that exist only inside Claude (account sync, bundled, connectors) come from snapshots
    # that Claude writes during /skills-hub scan; a script cannot list them by itself.
    for name in config.get("snapshots", []):
        snap = load(private / name)
        if snap is None:
            limits.append(f"{name}: snapshot missing")
            continue
        for item in snap["items"]:
            rec = {"version": UNKNOWN, "license": UNKNOWN, "last_updated": UNKNOWN, "path": UNKNOWN,
                   "description": UNKNOWN, "scope": snap["scope"], "source": snap["source"],
                   "asset_type": snap["asset_type"], **item}
            rec["hash"] = sha({k: rec[k] for k in ("name", "asset_type", "description", "version")})
            rec["evidence"] = f"{snap['evidence']} ({snap['captured']})"
            rec["key"] = f"snapshot:{rec['asset_type']}:{rec['scope']}:{rec['name']}"
            found.append(rec)
    return list({r["key"]: r for r in reversed(found)}.values())[::-1], limits  # first source wins


def assign_ids(found, ids):
    """IDs are kept per source key, so they never change once issued."""
    used = set(ids.values())
    order = sorted(found, key=lambda r: (r["name"], r["last_updated"] if r["last_updated"] != UNKNOWN else ""),
                   reverse=True)  # the newest copy of a name gets the plain ID
    for r in order:
        if r["key"] not in ids:
            base = f"{PREFIX[r['asset_type']]}-{slug(r['name'])}"
            new = base if base not in used else f"{base}-{sha(r['key'].encode('utf-8'))[:6]}"
            ids[r["key"]] = new
            used.add(new)
        r["id"] = ids[r["key"]]
    return ids


def merge(previous, found, today):
    """Compare with the last scan. Returns (records, changes)."""
    old = {r["id"]: r for r in previous}
    out, changes = [], []
    for r in found:
        before = old.pop(r["id"], None)
        r["status"] = "active"
        r["first_seen"] = before["first_seen"] if before else today
        if before is None:
            changes.append(("added", r["id"]))
        elif before["status"] == "archived":
            changes.append(("restored", r["id"]))
        elif before["hash"] != r["hash"]:
            changes.append(("modified", r["id"]))
        out.append(r)
    for r in old.values():
        if r["status"] != "archived":
            r = {**r, "status": "archived"}
            changes.append(("archived", r["id"]))
        out.append(r)
    return sorted(out, key=lambda r: r["id"]), changes


def main():
    utf8_stdout()
    private = private_dir()
    config = load(private / "config.json")
    if config is None:
        raise SystemExit(f"Missing {private / 'config.json'}; copy config.example.json there first.")
    today = dt.date.today().isoformat()
    found, limits = scan(config, private)
    ids = assign_ids(found, load(private / "ids.json", {}))
    previous = load(private / "inventory.raw.json", {"records": []})["records"]
    records, changes = merge(previous, found, today)
    save_if_changed(private / "ids.json", dict(sorted(ids.items())))
    save_if_changed(private / "inventory.raw.json", {"records": records, "limits": limits})
    if changes:
        log = load(private / "changes.json", [])
        log.append({"date": today, "changes": [{"action": a, "id": i} for a, i in changes]})
        save_if_changed(private / "changes.json", log)
    print(f"Scanned {len(found)} assets; {len(changes)} change(s).")
    for action, asset in changes:
        print(f"  {action}: {asset}")
    return changes


if __name__ == "__main__":
    main()
