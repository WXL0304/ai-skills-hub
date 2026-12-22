# User guide

## Everyday use

In Claude Code, run `/skills-hub` with one of: `scan`, `update`, `test`, `audit`, `portfolio`, `preview`, `report`, `traffic`, `sync`, `propose`, `release`. Without Claude, use the scripts directly:

```
python scripts/hub.py scan
python scripts/hub.py update
python scripts/hub.py preview
python scripts/hub.py approve
python scripts/hub.py add --ids <id>
python scripts/hub.py propose
```

`approve` lists what is waiting. Add `--ids a,b` or `--all` to approve. `add` copies approved records into `data/` on your branch. `propose` is a dry run until you add `--confirm`; it pushes the branch, and you open the pull request. `sync` copies the wording on GitHub back into the private files. GitHub is the [only source of what is public](cloud-first.md).

On Windows, set `PYTHONUTF8=1` if non-English text looks wrong.

## First-time setup

1. Create a folder named `private` beside the repository.
2. Copy `config.example.json` to `private/config.json` and list the folders you want scanned. Only these are read.
3. Create `private/denylist.json` with words that must never be published: `{"terms": ["client name"]}`.
4. Copy `skills/skills-hub` to `~/.claude/skills/skills-hub` and add `hub-path.txt` with the repository path.

## Scoring several repositories

Create `private/portfolio.json`. `portfolio` reads these folders and writes a private report; it changes nothing.

```
{
  "github_user": "your-name",
  "repositories": [
    { "name": "my-repo", "path": "C:/path/to/my-repo", "business_value": { "points": 10, "evidence": "Why" } }
  ],
  "project_roots": ["C:/path/to/projects"],
  "known_folders": ["my-repo"]
}
```

## Maintenance routine

The [maintenance guide](maintenance.md) has the full steps, including what to do when something goes wrong.

| When | Do |
|---|---|
| After adding or changing a skill | `update`, review the wording, `preview`, `approve`, `add`, `propose` |
| Monthly | `scan`, then `report` to look for duplicates and stale items |
| Monthly | `portfolio` to score the repositories and find projects that are not registered |
| After publishing a new version | Add it to `CHANGELOG.md`, merge it, then `release` |
| After a failed deployment | Open the Actions tab, fix the first error, run `audit`, open another pull request |

To undo a publication, revert it on GitHub. To hide one record, remove it from `data/` in a pull request. Git history keeps earlier versions, so treat anything once published as public.

## Optional scheduled scan

A scheduled scan updates only the private inventory. In PowerShell:

```powershell
schtasks /Create /SC WEEKLY /D MON /ST 09:00 /TN "Skills Hub scan" /TR "python \"<repository path>\scripts\hub.py\" scan"
```

It sees files only. Run `/skills-hub scan` to refresh account skills and connectors.

## Problems

| Message | Fix |
|---|---|
| Missing config.json | Do steps 1 and 2 of the setup |
| BLOCK ... private term | Reword the record in `private/curation.json` |
| records waiting for approval | Run `approve`; edited wording must be approved again |
| full testing points need a Verified status | Lower the testing points or record a passing run |
