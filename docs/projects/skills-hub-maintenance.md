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

**On track. Performance 100, delivery 92, pass line 85** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Keep this site correct and current without publishing anything private or unapproved.

Taken from the site's own release checks and roadmap. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Tests of the original skills passed | 20 | 27 of 27 | 27 | 20.0 | Met | Run again on 22 December 2026 |
| Privacy check findings | 20 | 0 | 0 | 20.0 | Met | Security check, 22 December 2026 |
| Page and link problems | 20 | 0 | 0 | 20.0 | Met | Site check, 22 December 2026 |
| Records published without approval | 20 | 0 | 0 | 20.0 | Met | The publishing step exports only approved wording |
| Most-used official skills tested | 20 | 5 | 5 | 20.0 | Met | dataviz, xlsx, pdf, docx and pptx each have a dated, partial test. The skills were chosen by hand, because use is not counted |

Gates, which no score can replace:

- Met: The privacy check has no findings. 0 findings on 22 December 2026.
- Met: Every public record is approved word by word. A changed record is held back until it is approved again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| All five tests are partial: docx and pptx were tested by editing existing files only | Their own scripts and new files need add-on packages that are not installed on this computer | Install the packages in a separate folder, then make one new document and one new deck with the skills' scripts | Both new files open without a repair message, and the skills' own check passes | Open |

Delivery, 92 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README explains the site, its five steps and its labels, and links to separate guides for use, maintenance, design and method. Three limits are stated. |
| Reproducibility | 20/20 | It needs only Python 3.10. The reviewed data is in the repository, so the whole site can be built and tested from these files alone. |
| Testing | 20/20 | The site's own tests and all 27 skill tests passed on 22 December 2026, together with 155 page views in a real browser. GitHub runs the checks before each deployment. |
| Business value | 12/20 | It maintains this whole website, which is public and in regular use. That earns the 12 points for real use and a finished result. The time saved has not been measured, and nobody else has set it up. |
| Security | 15/15 | Private and public data are kept apart, and a changed record is held back until its wording is approved again. The privacy check of 22 December 2026 found nothing. Automatic runs are read-only by default. |
| Maintainability | 10/10 | Versions 2.0.0 and 3.0.0 are released with a changelog. The contributing notes list the checks to run, and private and generated files stay out of the repository. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time saved was not measured | Time the next 3 updates, from scan to publication, and one update of the same list by hand. | The 3 times and the manual time are on this page |
| Business value | -4 | Nobody else has set it up | Ask one person to follow the user guide on another computer. Note every step where they stop. | A second person builds the site, and the guide is corrected |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
