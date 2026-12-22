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

## Limits

- Skills that exist only inside Claude are listed by Claude, so that part of the inventory is as current as its last scan.
- Most official skills here have no recorded test and stay unrated.
- Quality scores are structured judgment with written evidence, not a benchmark.

## License

Original code and text in this repository are under the [MIT License](LICENSE), except records marked "All rights reserved", which describe work whose source is not published here. The fonts in `dashboard/assets/fonts` use the SIL Open Font License. Names of third-party products belong to their owners. This project is not affiliated with Anthropic.
