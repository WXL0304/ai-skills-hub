---
name: skills-hub
description: Maintain the AI Skills Hub and GitHub portfolio - scan Claude skills, run skill tests, audit quality and privacy, score repositories, preview the dashboard, write reports, and publish or release after approval. Use when the user runs /skills-hub or asks to refresh, check, preview or publish their skills inventory, dashboard or portfolio. Not for creating new skills.
metadata:
  version: "3.0.0"
---

# Skills Hub

Run from the hub repository. Its path is the single line in `hub-path.txt` next to this file; if that file is missing, ask the user where the repository is and write it. Private data is in the `private` folder beside the repository, or in `$SKILLS_HUB_PRIVATE`. Set `PYTHONUTF8=1` on Windows.

The request is: `$ARGUMENTS`. With no argument, run `scan` and summarize what changed.

| Request | Do this |
|---|---|
| `scan` | Refresh the snapshots (below), then `python scripts/hub.py scan` |
| `update` | `scan`, fill in new records (below), then `python scripts/hub.py update` |
| `test` | `python scripts/hub.py test`, then report any failure with its cause |
| `audit` | `python scripts/hub.py audit` |
| `portfolio` | `python scripts/hub.py portfolio`, then summarize the report (below) |
| `cases` | `python scripts/hub.py cases` writes a page in `docs/projects` for each approved project |
| `preview` | `python scripts/hub.py preview`, then open the address it prints |
| `report` | `python scripts/hub.py report`, then summarize the file it names |
| `traffic` | `python scripts/hub.py traffic`, then summarize the private report. Never call stars or clones views |
| `releases` | `python scripts/hub.py releases` refreshes the release list for the activity page |
| `sync` | `python scripts/hub.py sync` copies the public wording on GitHub into the private files, after a backup |
| `publish` or `propose` | Follow "Publish" below |
| `release` | After the merge: `python scripts/hub.py release`, show the notes, and add `--confirm` only after a yes |

## Refresh the snapshots
A script cannot see skills that exist only inside Claude. Compare the skills, commands and connectors available in this session with `private/sources/*.json`. Edit `items` and `captured` only where something really changed. Record names only for connectors, never their configuration.

## Fill in new records
For each added or modified ID, read its definition and add an entry to `private/curation.json`, in the same shape as its neighbors. Write descriptions in your own words. Use `Unknown` for anything you cannot verify. Set `visibility` to `candidate` only if the record contains no client, employer, personal or third-party source content; otherwise `private`.

Add scores to `private/assessments.json` only with written evidence for all six areas. `Verified` needs a real run that passed. Test with sample data in a temporary folder. Do not run skills that delete files, send messages, pay or deploy.

## Portfolio review
The report scores each registered repository, lists gaps on GitHub, and names project folders that are not registered. For each new folder, ask the user whether it may be used before opening its files. Suggest at most three improvements, highest value first. Never raise `business_value` points without new evidence from the user or a measured test.

For a new project, write its case in `private/curation.json`: problem, solution, architecture, workflow, results, impact, limitations and future improvements. Use only measured results. Write "Not measured yet" where there is no measurement.

## Publish
GitHub decides what is public. Never rebuild `data/` from the private files and never push to `main`.

1. Fetch and merge `origin/main`, then work on a branch. Run `update`, `audit` and `preview`, then `node tests/browser/quality.mjs ../private/preview-site` if pages or styles changed. Stop if a check fails.
2. Run `python scripts/hub.py approve` and show the user every waiting record with its exact wording.
3. After the user says yes to named records, run `python scripts/hub.py approve --ids <those ids>`. Use `--all` only if they approved everything shown. Then run `python scripts/hub.py add --ids <those ids>`.
4. Run `python scripts/hub.py propose` and show the file summary.
5. Run it again with `--confirm` only after the user agrees to push. Open a pull request. After it is merged, check that the workflow passed and the site loads, then run `sync`.

## Rules
- Scanning is read-only. Never delete, move or overwrite a user's skill. Merging or removing one needs a separate yes.
- Never copy anything from `private` into the repository by hand.
- Never print a secret that the audit finds; name the file and line.
