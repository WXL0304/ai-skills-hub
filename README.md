# AI Skills Hub

[![XLWave Labs. Turning Ideas Into Intelligent Systems.](dashboard/assets/og/home.png)](https://wxl0304.github.io/)

The AI projects and Claude skills I build, the official skills I use, and what was tested, in one searchable dashboard.

- **Dashboard:** [wxl0304.github.io](https://wxl0304.github.io/), built from `dashboard/`
- **Data:** [`data/skills.public.json`](data/skills.public.json) and [`data/workflows.public.json`](data/workflows.public.json)
- **Case studies:** [on the site](https://wxl0304.github.io/projects/), or as text in [`docs/projects`](docs/projects)
- **Demo:** [34 seconds, no sound](https://wxl0304.github.io/#tour)

## Original skills

| Skill | What it does | Tests |
|---|---|---:|
| [kdp-quality-control](skills/kdp-quality-control/SKILL.md) | Checks a paperback PDF against Amazon KDP print rules | 6 |
| [meeting-intelligence](skills/meeting-intelligence/SKILL.md) | Writes minutes, then checks numbers, quotes, owners and dates against the transcript | 8 |
| [project-risk-audit](skills/project-risk-audit/SKILL.md) | Builds and checks a ranked risk register | 6 |
| [carbon-market-research](skills/carbon-market-research/SKILL.md) | Researches carbon markets with a checked evidence list | 7 |
| [skills-hub](skills/skills-hub/SKILL.md) | Maintains this repository | Pipeline tests |

The dashboard also counts animation-studio, a private video skill whose source is not in this repository.

To use one, copy its folder to `~/.claude/skills/` and ask Claude for the task, or type its name after `/`. The scripts also run without Claude.

## How it works

1. A local script scans approved folders, read-only, into a private inventory outside this repository.
2. Records are classified, checked for duplicates and scored from written evidence.
3. Secrets, personal paths and private terms are blocked.
4. I approve each record's exact wording. Any later edit needs a new approval.
5. GitHub Actions validates the approved data and builds the site.

GitHub Actions never reads my computer. It only sees files in this repository.

## What the labels mean

- **Official** skills are made by Anthropic and listed as tools I use. Their source code is not copied here.
- **Custom** skills and workflows were built by me with Claude.
- **Third-party** skills are made by others and credited to their authors. Their source code is not copied here.
- **Verified** means a real run passed; the test note says what it covered.
- **Unrated** means there is not enough evidence for a score.

## Quick start

Python 3.10 or later, no packages to install.

```
git clone https://github.com/WXL0304/ai-skills-hub.git
cd ai-skills-hub
python skills/project-risk-audit/scripts/check_register.py skills/project-risk-audit/examples/register.csv
python scripts/hub.py --help
python -m unittest discover tests
```

See the [user guide](docs/user-guide.md), [maintenance guide](docs/maintenance.md), [architecture](docs/architecture.md), [design system](docs/design-system.md), [analytics](docs/analytics.md), [method](docs/methodology.md), [project evaluation](docs/project-evaluation.md), [scorecards](docs/scorecards.md), [site search](docs/site-search.md) and [contributing notes](docs/contributing.md).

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
| All five tests are partial | Some scripts of docx, pptx and xlsx need LibreOffice, which is not installed on this computer; PDF forms and scanned pages have no sample yet | Test a PDF form and a scanned page first, then the LibreOffice scripts on a computer that has it | Each of these functions has a dated result | Open |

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

## Limits

- Skills that exist only inside Claude are listed by Claude, so that part of the inventory is as current as its last scan.
- Most official skills here have no recorded test and stay unrated.
- Quality scores are structured judgment with written evidence, not a benchmark.

## License

Original code and text in this repository are under the [MIT License](LICENSE), except records marked "All rights reserved", which describe work whose source is not published here. The fonts in `dashboard/assets/fonts` use the SIL Open Font License. Names of third-party products belong to their owners. This project is not affiliated with Anthropic.
