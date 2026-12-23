# Website design

The design of this site: one showcase page, clear tool pages, two languages, and the same care on a phone.

## Business problem

Work was spread over two sites that repeated each other, and one style cannot both impress a new visitor and help a returning one find things.

## Solution

One site with two modes: a dark showcase for the first visit, and calm tool pages for searching, comparing and reading.

## Architecture

Python scripts turn reviewed data into plain HTML in two languages. One file holds every color, font and distance. Scripts add search, filters and motion, and the text can be read without them.

## Workflow

- Choose a direction
- Write the design rules
- Build both modes
- Preview and approve
- Check every page
- Publish

## Test results

- No sideways scrolling or page error at any checked width
- Every button on a phone is at least 44 pixels high

## Business impact

One address shows all the work, and a new project gets its pages in both languages from its data.

## Limitations

- Checked in Chrome only
- The home page has only a dark theme

## Future improvements

- Watch new visitors use the site and fix where they stop
- Check it in Safari and Firefox

## Technology

Python, CSS, JavaScript, WebGL

## Test status

Partially Tested. 2026-12-22: every page was opened at four widths and in light and dark, and 7 pages were scored with Lighthouse on phone and desktop settings.

Repository: <https://github.com/WXL0304/ai-skills-hub>

Demo: <https://wxl0304.github.io/>

<!-- self-check:start -->
## Project evaluation

**On track. Performance 100, delivery 89, pass line 80** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Let a visitor see what this site is, find a project and read it easily on any screen.

Taken from the site's own design rules and release checks. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Lowest Lighthouse score: speed | 14 | At least 90 | 90 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Lowest Lighthouse score: accessibility | 14 | At least 95 | 96 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Lowest Lighthouse score: best practices | 14 | At least 90 | 100 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Lowest Lighthouse score: search | 14 | At least 90 | 100 | 14.3 | Met | 7 pages on phone and desktop settings, 22 December 2026 |
| Page views with sideways scrolling, an error or a missing file | 14 | 0 | 0 | 14.3 | Met | 205 views in Chrome at four widths, 22 December 2026 |
| Phone buttons lower than 44 pixels | 14 | 0 | 0 | 14.3 | Met | 424 buttons on 41 pages, 22 December 2026. Before the fix, more than half were lower |
| Pages that exist in both languages | 14 | 100% | 100% | 14.3 | Met | Site check, 22 December 2026. The stand-alone animation demo is not counted |

Gates, which no score can replace:

- Met: A new layout is approved from a preview before it goes online. The showcase, the tool pages and the merged site were each approved.
- Met: The text can be read without scripts. Browser check, 22 December 2026.
- Met: Motion stops when a device asks for less. Browser check, 22 December 2026.

Gaps: none. Every target is met.

Delivery, 89 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The design rules list every color, font, distance and part, and explain the two modes. The README shows how to build the site, and three limits of the design are stated. |
| Reproducibility | 20/20 | Fonts, styles and reviewed data are in the repository. Python 3.10 builds the whole site from these files alone. |
| Testing | 20/20 | Every page is opened in a real browser at four widths and in both themes before each release. Lighthouse runs once a month, and a new script measures buttons and covered links. |
| Business value | 12/20 | This whole website uses the design and is public, which earns the 12 points for real use and a finished result. Neither the benefit for visitors nor their opinions have been collected. |
| Security | 15/15 | Pages load nothing from other companies unless a visitor opens the comments. There are no cookies, and a strict rule blocks foreign scripts. |
| Maintainability | 7/10 | One file holds all design values, and the changelog covers the changes since version 3.0.0. The current design is not a numbered release yet. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | It was not measured whether visitors find things faster | Ask 5 people who have not seen the site to find one project and its score. Time each one. | The 5 times are on this page |
| Business value | -4 | No opinions from visitors have been collected | Ask the same 5 people what the site is about after 10 seconds, and what confused them. | The answers and the changes made are recorded |
| Maintainability | -3 | The current version is not a numbered release yet | Publish version 3.1.0 on GitHub after this page is approved. | Version 3.1.0 is on the releases page |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
