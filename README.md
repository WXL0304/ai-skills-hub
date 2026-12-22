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
- **Verified** means a real run passed; the test note says what it covered.
- **Unrated** means there is not enough evidence for a score.

## Project self-check standard (100 points)

I check each public project repository against the same standard. `python scripts/hub.py portfolio` runs the fixed checks; business value is a judgment.

| Area | Points | What is checked |
|---|---:|---|
| Documentation | 15 | README 5, quick start 4, architecture or method 3, stated limits 3 |
| Reproducibility | 20 | Requirements stated 5, sample data 5, tests pass from the repository files alone 10 |
| Testing | 20 | Tests exist 6, tests pass 8, tests run on GitHub 6 |
| Business value | 20 | Judged from written evidence of real use; no evidence, no points |
| Security | 15 | No secrets, personal paths or private terms 7, license 3, security policy 2, read-only workflow permissions 3 |
| Maintainability | 10 | Changelog 3, versioned release 3, contributing notes 2, `.gitignore` 2 |
| **Total** | **100** | |

Skills use a separate 100-point standard. Both are in the [method](docs/methodology.md).

## Quick start

Python 3.10 or later, no packages to install.

```
git clone https://github.com/WXL0304/ai-skills-hub.git
cd ai-skills-hub
python skills/project-risk-audit/scripts/check_register.py skills/project-risk-audit/examples/register.csv
python scripts/hub.py --help
python -m unittest discover tests
```

See the [user guide](docs/user-guide.md), [maintenance guide](docs/maintenance.md), [architecture](docs/architecture.md), [design system](docs/design-system.md), [analytics](docs/analytics.md), [method](docs/methodology.md) and [contributing notes](docs/contributing.md).

## Limits

- Skills that exist only inside Claude are listed by Claude, so that part of the inventory is as current as its last scan.
- Most official skills here have no recorded test and stay unrated.
- Quality scores are structured judgment with written evidence, not a benchmark.

## License

Original code and text in this repository are under the [MIT License](LICENSE), except records marked "All rights reserved", which describe work whose source is not published here. The fonts in `dashboard/assets/fonts` use the SIL Open Font License. Names of third-party products belong to their owners. This project is not affiliated with Anthropic.
