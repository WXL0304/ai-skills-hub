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
## Project evaluation

**Attention. Performance 84, delivery 92, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Keep this site correct and current without publishing anything private or unapproved.

Taken from the site's own release checks and roadmap. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Tests of the original skills passed | 20 | 27 of 27 | 27 | 20.0 | Met | Run again on 22 December 2026 |
| Privacy check findings | 20 | 0 | 0 | 20.0 | Met | Security check, 22 December 2026 |
| Page and link problems | 20 | 0 | 0 | 20.0 | Met | Site check, 22 December 2026 |
| Records published without approval | 20 | 0 | 0 | 20.0 | Met | The publishing step exports only approved wording |
| Most-used official skills tested | 20 | 5 | 1 | 4.0 | Below target | 1 official skill has a recorded, partial test |

Gates, which no score can replace:

- Met: The privacy check has no findings. 0 findings on 22 December 2026.
- Met: Every public record is approved word by word. A changed record is held back until it is approved again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 4 of the 5 most-used official skills have no test | Original skills were tested first | Run the other 4 on sample files | 5 of 5 have a dated result | Open |

Delivery, 92 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 20/20 | - |
| Testing | 20/20 | - |
| Business value | 12/20 | More evidence of real use 8 |
| Security | 15/15 | - |
| Maintainability | 10/10 | - |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
