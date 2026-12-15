# AI Skills Hub

A maintained inventory of the Claude skills I use and the AI workflows I have built, with a searchable dashboard.

- **Dashboard:** [wxl0304.github.io/ai-skills-hub](https://wxl0304.github.io/ai-skills-hub/), built from `dashboard/`
- **Data:** [`data/skills.public.json`](data/skills.public.json) and [`data/workflows.public.json`](data/workflows.public.json)
- **Maintenance skill:** [`skills/skills-hub`](skills/skills-hub/SKILL.md)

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

## Run it yourself

Python 3.10 or later, no packages to install.

```
python scripts/hub.py --help
python -m unittest discover tests
```

See the [user guide](docs/user-guide.md), [architecture](docs/architecture.md), [method](docs/methodology.md) and [contributing notes](docs/contributing.md).

## License

Original code and text in this repository are under the [MIT License](LICENSE), except records marked "All rights reserved", which describe work whose source is not published here. Names of third-party products belong to their owners. This project is not affiliated with Anthropic.
