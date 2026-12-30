"""Scan files for secrets, personal paths and private terms before anything is published.

Generic patterns run everywhere, including CI. Private terms (clients, employers, pen names) are read
from <private>/denylist.json, so the list itself is never published. Its optional "allow" entry names the
terms that one file may contain: {"allow": {"path/in/repo.json": ["term"]}}. Matches are reported by rule and
line only; the matched text is not printed.

Usage: python scripts/security_check.py [path ...]     default: the repository
"""
import gzip
import json
import re
import struct
import sys
from pathlib import Path

from common import REPO, load, private_dir, utf8_stdout

PATTERNS = {
    "private key": r"-----BEGIN [A-Z ]*PRIVATE KEY-----",
    "GitHub token": r"\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,})\b",
    "Anthropic or OpenAI key": r"\bsk-[A-Za-z0-9_-]{20,}",
    "AWS key": r"\bAKIA[0-9A-Z]{16}\b",
    "Google key": r"\bAIza[0-9A-Za-z_-]{35}\b",
    "Slack token": r"\bxox[abprs]-[0-9A-Za-z-]{10,}",
    "assigned secret": r"(?i)\b(?:api[_-]?key|secret|password|access[_-]?token)\b\s*[:=]\s*[\"'][^\"'\s]{12,}[\"']",
    "personal path": r"(?i)(?:[a-z]:[\\/]+users[\\/]+|/users/|/home/)[a-z0-9._-]+[\\/]",
    "email address": r"\b[\w.+-]+@(?!users\.noreply\.github\.com)[\w-]+\.[a-z]{2,}\b",
}
SKIP_DIRS = {".git", "dist", "__pycache__", "node_modules"}
# Pictures, fonts and video are allowed only in an assets or docs folder. Their bytes are searched for paths and
# terms, such as those an editor may leave in metadata; what a picture shows must still be reviewed by a person.
MEDIA = {".png", ".webp", ".woff2", ".mp4"}
# Packed 3D models, by name (scripts/pack_robot.py). Each is unpacked: its text part is searched like any text file, and
# the rest must be exactly the numbers that part describes, so nothing else can travel in the file.
MODELS = {"nexbot.bin"}
# What XL-01 learned (scripts/xl01_learn.mjs): one line of JSON with the words, then one number for each word and answer.
TABLES = {"table.en.bin", "table.zh.bin"}
TEXT = {".py", ".js", ".mjs", ".json", ".md", ".html", ".css", ".yml", ".yaml", ".txt", ".csv", ".srt", ".svg", ".xml", ""}


def files(paths):
    for p in map(Path, paths):
        if p.is_file():
            yield p
        else:
            for f in sorted(p.rglob("*")):
                if f.is_file() and not SKIP_DIRS & set(f.relative_to(p).parts[:-1]):
                    yield f


def model_text(f):
    """The text part of a packed model, or None when the file holds anything besides its model."""
    try:
        raw = gzip.decompress(f.read_bytes())
        size = struct.unpack_from("<I", raw)[0]
        text = raw[4:4 + size].decode()
        end = 0
        for m in json.loads(text)["meshes"]:
            for start, length in ((m["p"], m["v"] * 8), (m["n"], m["v"] * 4), (m["i"], m["f"] * 2)):
                if start != (end + 3) // 4 * 4:
                    return None
                end = start + length
        return text if len(raw) == 4 + size + end else None
    except (OSError, EOFError, ValueError, KeyError, TypeError, struct.error):
        return None


def table_text(f):
    """The words of a learned table, or None when the file holds anything besides its table."""
    try:
        text, _, rest = gzip.decompress(f.read_bytes()).partition(b"\n")
        table = json.loads(text)
        return text.decode() if len(rest) == len(table["words"]) * len(table["start"]) else None
    except (OSError, EOFError, ValueError, KeyError, TypeError):
        return None


def check(paths, terms=(), allow=None):
    findings, count, every = [], 0, terms
    for f in files(paths):
        full = f.resolve()
        ok = (allow or {}).get(full.relative_to(REPO).as_posix(), ()) if full.is_relative_to(REPO) else ()
        terms = [t for t in every if t not in ok]
        if f.suffix.lower() in MEDIA and {"assets", "docs"} & set(f.parts):
            count += 1
            raw = f.read_bytes().lower()
            if re.search(rb"[a-z]:[\\/]users[\\/]|/users/|/home/", raw):
                findings.append((f, 0, "personal path"))
            findings += [(f, 0, "private term") for t in terms if len(t.encode()) > 4 and t.lower().encode() in raw]
            continue
        packed = model_text(f) if f.name in MODELS and "assets" in f.parts else table_text(f) if f.name in TABLES and {"answers", "data"} & set(f.parts) else None
        if packed is None and f.suffix.lower() not in TEXT and f.name != ".gitignore":
            findings.append((f, 0, "unexpected file type"))
            continue
        count += 1
        for n, line in enumerate((packed or f.read_text(encoding="utf-8", errors="replace")).splitlines(), 1):
            for rule, rx in PATTERNS.items():
                if re.search(rx, line):
                    findings.append((f, n, rule))
            low = line.lower()
            findings += [(f, n, "private term") for t in terms if t.lower() in low]
    return findings, count


def main(argv=None):
    utf8_stdout()
    argv = sys.argv[1:] if argv is None else argv
    private = private_dir()
    deny = load(private / "denylist.json", {"terms": []})
    terms = deny["terms"]
    findings, count = check(argv or [REPO], terms, deny.get("allow"))
    for f, n, rule in findings:
        print(f"BLOCK {f}:{n} {rule}")
    scope = f"{len(terms)} private terms" if terms else "generic patterns only, no private term list here"
    print(f"{count} files checked ({scope}); {len(findings)} finding(s).")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
