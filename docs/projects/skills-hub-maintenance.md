# Skills hub maintenance

Keeps this site current: scan, test, review for privacy, approve, then publish.

## Business problem

AI skills pile up across folders, plugins and accounts, and publishing a list can leak private details.

## Solution

Private and public data are kept apart, and a record is published only after its exact wording is approved.

## Architecture

Standard-library Python on the local computer, reviewed JSON in Git, and a static site built by GitHub Actions.

## Workflow

- Scan approved folders, read-only
- Classify and score from evidence
- Run every skill test
- Block secrets and private terms
- Approve the exact wording
- Build and deploy

## Test results

- Incremental scans with no commit when nothing changed
- Automatic checks for secrets, personal paths and private terms

## Business impact

Not measured yet. It replaces a manual inventory; the time saved has not been recorded.

## Limitations

- Skills stored only inside Claude must be listed by Claude, not by the script
- Most official skills have no recorded test

## Future improvements

- Test the official skills used most
- Add a monthly quality report

## Technology

Python, GitHub Actions

## Test status

Partially Tested. 2026-12-15: every stage ran on real data, including two approved publications to GitHub Pages.

Repository: <https://github.com/WXL0304/ai-skills-hub>

Demo: <https://wxl0304.github.io/ai-skills-hub/>
