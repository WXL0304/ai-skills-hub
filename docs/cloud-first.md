# Cloud-first workflow

GitHub is the single source of truth for this site. Muse and Claude both edit
in the cloud; any local clone is only a backup/working copy.

## Rules for every editor (human or AI)

1. Pull before editing (`git pull --ff-only`), or edit through the GitHub web
   UI / API against current `main`.
2. Prefer a branch + pull request for anything beyond a small data edit.
   CI (`validate.yml`) runs the same checks as the deploy build.
3. `data/` in this repository is authoritative. Records added in the cloud
   must not be dropped or reworded by a local run, so no local command
   regenerates it. `hub.py update` only reports differences, and the old
   `hub.py publish` is gone.
4. The private inventory (`../private`, outside this repo) stays private.
   It is an input for local curation only; it no longer defines what is
   published. `hub.py sync` copies the public wording into it, after a backup.
   To propose a locally approved record, use a branch and
   `hub.py add --ids <id>`: it changes the named records and nothing else.
   To retire a cloud record, remove it from `data/` in a PR.
5. Publishing is automatic: `wxl0304.github.io` builds from this
   repository's `main` (see `HUB_VERSION` there; `main` = follow HEAD,
   a commit SHA = pinned rollback). `hub.py propose --confirm` checks a branch
   and pushes it; the site changes only after its pull request is merged.

## Rollback

Set `HUB_VERSION` in `wxl0304.github.io` to a known-good commit SHA and
push; the site rebuilds from that commit. Set it back to `main` to resume
following HEAD.
