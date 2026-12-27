"""Shared helpers for the AI Skills Hub pipeline (Python standard library only)."""
import hashlib
import json
import os
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
DATA = REPO / "data"
UNKNOWN = "Unknown"

# Projects told on another project's page: slug -> (that page's slug, section). The record and its scorecard stay; the old address forwards.
MERGED = {"xl01-site-robot": ("3d-character-creation", "xl01")}

ASSET_TYPES = ["Skill", "Command", "Agent", "MCP", "Hook", "Script", "Prompt Template", "Workflow"]
SOURCES = ["Official", "Custom", "Third-Party"]
TEST_STATUSES = ["Verified", "Partially Tested", "Untested", "Failed", "Blocked"]
GRADES = ["S", "A", "B", "C", "Unrated"]
WEIGHTS = {"clarity": 15, "reusability": 20, "automation": 15,
           "documentation": 15, "testing": 20, "safety": 15}

# The only fields that may ever leave the private inventory.
PUBLIC_FIELDS = ["id", "name", "name_zh", "asset_type", "description", "description_zh", "category", "tags",
                 "source", "author", "scope", "command", "use_cases", "input", "input_zh", "output", "output_zh",
                 "dependencies", "version", "license", "quality", "test_status", "test_note", "test_note_zh",
                 "last_updated", "documentation", "source_url", "project"]


def utf8_stdout():
    for stream in (sys.stdout, sys.stderr):
        if hasattr(stream, "reconfigure"):
            stream.reconfigure(encoding="utf-8")


def private_dir():
    """Private data lives outside the repository: $SKILLS_HUB_PRIVATE or ../private."""
    p = Path(os.environ.get("SKILLS_HUB_PRIVATE") or REPO.parent / "private").resolve()
    if p == REPO or REPO in p.parents:
        sys.exit("The private folder must be outside the repository.")
    return p


def load(path, default=None):
    path = Path(path)
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8-sig"))


def dumps(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2) + "\n"


def save_if_changed(path, obj):
    """Write only when the content differs, so a no-op run leaves no diff."""
    path, text = Path(path), dumps(obj)
    if path.exists() and path.read_text(encoding="utf-8") == text:
        return False
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text, encoding="utf-8", newline="\n")
    return True


def slug(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "asset"


def sha(data):
    if not isinstance(data, bytes):
        data = json.dumps(data, ensure_ascii=False, sort_keys=True).encode("utf-8")
    return hashlib.sha256(data).hexdigest()


def frontmatter(text):
    """Parse the flat key/value part of a SKILL.md header, including folded values."""
    m = re.match(r"^﻿?---\s*\n(.*?)\n---\s*(?:\n|$)", text.replace("\r\n", "\n"), re.S)
    if not m:
        return {}
    out, key = {}, None
    for line in m.group(1).split("\n"):
        kv = re.match(r"^([A-Za-z][\w-]*):\s*(.*)$", line)
        if kv:
            key = kv.group(1)
            value = kv.group(2).strip()
            out[key] = "" if re.fullmatch(r"[>|][+-]?", value) else value.strip("\"'")
        elif key and line.startswith((" ", "\t")) and line.strip():
            out[key] = (out[key] + " " + line.strip()).strip()
    return out


def grade(score):
    if score is None:
        return "Unrated"
    return "S" if score >= 90 else "A" if score >= 80 else "B" if score >= 65 else "C"
