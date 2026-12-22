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

One approved list replaces a manual inventory and feeds the whole website.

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

Demo: <https://wxl0304.github.io/>

<!-- self-check:start -->
## Self-check

**92 of 100. Pass line: 85. Passed** (checked 2026-12-22).

It reads private records and publishes to the public web, so a leak is the main risk. The line starts at 75 for every project, +5 because it handles private or restricted information, +5 because it publishes to the public web.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | README 5, Quick start 4, Architecture or method described 3, Limits stated 3 | - |
| Reproducibility | 20/20 | Requirements stated 5, Sample data included 5, Tests pass from the repository files alone 10 | - |
| Testing | 20/20 | Automated tests exist 6, Automated tests pass 8, Tests run on GitHub 6 | - |
| Business value | 12/20 | It maintains this whole website and its public records. | More evidence of real use 8 |
| Security | 15/15 | No secrets, personal paths or private terms 7, License 3, Security policy 2, Read-only workflow permissions by default 3 | - |
| Maintainability | 10/10 | Changelog 3, Versioned release 3, Contributing notes 2, .gitignore 2 | - |

Must pass, whatever the total:

- Met: The privacy check has no findings. 0 findings on 22 December 2026.
- Met: Every public record is approved word by word. A changed record is held back until it is approved again.

Room to improve:

- Business value: record how long an update takes, and let another person set it up
- Coverage: test the official skills used most

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
