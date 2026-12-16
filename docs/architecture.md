# Architecture

| Stage | Runs on | Code | Output |
|---|---|---|---|
| Scan | Local computer | `scan_skills.py` | Private raw inventory |
| Classify and approve | Local computer | `classify_skills.py`, `hub.py approve` | Private inventory, `data/*.json` |
| Validate | Local and CI | `validate_inventory.py`, `security_check.py`, `run_evaluations.py`, `tests/` | Pass or fail |
| Build | Local and CI | `generate_dashboard.py`, `site_pages.py` | `dist/` |
| Check the site | Local and CI | `site_check.py`, `tests/browser/` | Pass or fail |
| Deploy | CI | `deploy.yml` | GitHub Pages |

## Private and public data

The private folder sits beside the repository (`../private`, or `SKILLS_HUB_PRIVATE`). The scripts refuse a private folder inside the repository. It holds paths, hashes, snapshots, wording drafts, score evidence, approvals and the private term list. Only the fields in `PUBLIC_FIELDS` (`scripts/common.py`) can be exported.

Approval stores a fingerprint of the exact public record. If any public field changes, the record leaves the export until it is approved again.

Roadmap, capability and knowledge text is written in `private/site.json` and follows the same rule under the name `site-content`.

## The published pages

`site_pages.py` writes every page as complete HTML, in English and Chinese. `app.js` only adds filters, copy buttons, the theme switch and optional click counting, so all records are readable without JavaScript. Every asset address carries a fingerprint of the build, so a cached file from an older release is never reused. Links from version 2, such as `/#wf-local-meeting-copilot`, are sent to the new pages.

`site_check.py` checks links, headings and descriptions in the built files. `tests/browser/quality.mjs` opens them in Chrome.

## Private traffic history

`traffic.py` saves GitHub traffic to the private folder. See [analytics](analytics.md).

## Assets a script cannot see

Account and bundled skills, commands and connectors exist inside Claude, not as files in a known folder. Claude records their names in dated snapshot files during `/skills-hub scan`. The snapshot is only as current as its date.

## Choices

- **Plain HTML, CSS and JavaScript instead of React and Vite.** The site has 22 small pages and under a hundred records. No packages means nothing to update.
- **Python standard library only.** Nothing to install locally or in CI.
- **No scheduler by default.** New skills need a person to review their wording, so an unattended scan saves little. The user guide shows how to add one.
