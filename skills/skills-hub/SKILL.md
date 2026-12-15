---
name: skills-hub
description: Maintain the AI Skills Hub - scan Claude skills, update the private inventory, audit quality and privacy, preview the dashboard, report, and publish after approval. Use when the user runs /skills-hub or asks to refresh, check, preview or publish their skills inventory or dashboard. Not for creating new skills.
disable-model-invocation: false
---

# Skills Hub

Run from the hub repository. Its path is the single line in `hub-path.txt` next to this file; if that file is missing, ask the user where the repository is and write it. Private data is in the `private` folder beside the repository, or in `$SKILLS_HUB_PRIVATE`. Set `PYTHONUTF8=1` on Windows.

The request is: `$ARGUMENTS`. With no argument, run `scan` and summarize what changed.

| Request | Do this |
|---|---|
| `scan` | Refresh the snapshots (below), then `python scripts/hub.py scan` |
| `update` | `scan`, fill in new records (below), then `python scripts/hub.py update` |
| `audit` | `python scripts/hub.py audit` |
| `preview` | `python scripts/hub.py preview`, then open the address it prints |
| `report` | `python scripts/hub.py report`, then summarize the file it names |
| `publish` | Follow "Publish" below |

## Refresh the snapshots
A script cannot see skills that exist only inside Claude. Compare the skills, commands and connectors available in this session with `private/sources/*.json`. Edit `items` and `captured` only where something really changed. Record names only for connectors, never their configuration.

## Fill in new records
For each added or modified ID, read its definition and add an entry to `private/curation.json`, in the same shape as its neighbors. Write descriptions in your own words. Use `Unknown` for anything you cannot verify. Set `visibility` to `candidate` only if the record contains no client, employer, personal or third-party source content; otherwise `private`.

Add scores to `private/assessments.json` only with written evidence for all six areas. `Verified` needs a real run that passed. Test with sample data in a temporary folder. Do not run skills that delete files, send messages, pay or deploy.

## Publish
1. Run `update`, `audit` and `preview`. Stop if the audit fails.
2. Run `python scripts/hub.py approve` and show the user every waiting record with its exact wording.
3. After the user says yes to named records, run `python scripts/hub.py approve --ids <those ids>`. Use `--all` only if they approved everything shown.
4. Run `python scripts/hub.py publish` and show the file summary.
5. Run it again with `--confirm` only after the user agrees to push. Then check that the workflow passed and the site loads.

## Rules
- Scanning is read-only. Never delete, move or overwrite a user's skill. Merging or removing one needs a separate yes.
- Never copy anything from `private` into the repository by hand.
- Never print a secret that the audit finds; name the file and line.
