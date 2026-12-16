# Architecture

| Stage | Runs on | Code | Output |
|---|---|---|---|
| Scan | Local computer | `scan_skills.py` | Private raw inventory |
| Classify and approve | Local computer | `classify_skills.py`, `hub.py approve` | Private inventory, `data/*.json` |
| Validate | Local and CI | `validate_inventory.py`, `security_check.py`, `run_evaluations.py`, `tests/` | Pass or fail |
| Build | Local and CI | `generate_dashboard.py` | `dist/` |
| Deploy | CI | `deploy.yml` | GitHub Pages |

## Private and public data

The private folder sits beside the repository (`../private`, or `SKILLS_HUB_PRIVATE`). The scripts refuse a private folder inside the repository. It holds paths, hashes, snapshots, wording drafts, score evidence, approvals and the private term list. Only the fields in `PUBLIC_FIELDS` (`scripts/common.py`) can be exported.

Approval stores a fingerprint of the exact public record. If any public field changes, the record leaves the export until it is approved again.

Roadmap, capability and knowledge text is written in `private/site.json` and follows the same rule under the name `site-content`.

## The published page

The build writes the main content into `index.html`, and `app.js` replaces it with the interactive version. Search engines and readers without JavaScript therefore see the same records. Every asset and data address carries a fingerprint of the build, so a cached file from an older release is never reused.

## Assets a script cannot see

Account and bundled skills, commands and connectors exist inside Claude, not as files in a known folder. Claude records their names in dated snapshot files during `/skills-hub scan`. The snapshot is only as current as its date.

## Choices

- **Plain HTML, CSS and JavaScript instead of React and Vite.** The site is one page with under a hundred records. No build step means no packages to update.
- **Python standard library only.** Nothing to install locally or in CI.
- **No scheduler by default.** New skills need a person to review their wording, so an unattended scan saves little. The user guide shows how to add one.
