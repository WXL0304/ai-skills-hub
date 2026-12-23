# XL-01 desk pet and site guide

A small 3D robot that lives in the corner of this site, greets visitors and points them to the right page.

## Business problem

A site with many projects is hard to explore, and a chat box alone feels cold and often needs a paid service.

## Solution

A robot with a face and movements, whose answers come only from text that is already on the site.

## Architecture

The robot is built from simple shapes in code and drawn with Three.js. Each joint is one named number, and movements only change those numbers. The guide matches words in a question to a list made from the site's public data.

## Workflow

- Settle the look
- Build it from parts
- Teach it to move
- Fold it into a box
- Test it in the Lab
- Put it on every page

## Test results

- 12 core movements and 8 expressions work
- 20 rounds of folding and unfolding end where they started
- 209 KB to download, loaded after the page

## Business impact

Every page has a guide in two languages, with no server and no running cost.

## Limitations

- It matches words and does not understand a sentence
- It answers only from text on this site
- On a phone it is smaller and moves at 30 frames a second at most

## Future improvements

- Understand more ways to ask the same thing
- Measure it on real phones

## Technology

Three.js, JavaScript, Python

## Test status

Partially Tested. 2026-12-22: 20 logic tests, 34 Lab checks in a browser and the site's own robot checks passed. Not tried on a real phone.

Repository: <https://github.com/WXL0304/ai-skills-hub/tree/main/mascot>

<!-- self-check:start -->
## Project evaluation

**On track. Performance 84, delivery 85, pass line 80** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Greet visitors and lead them to the right page, without covering the page or inventing an answer.

Taken from the acceptance list in the robot's own project brief. It sets no weights, so every measure counts the same. The question test was added because the robot now guides visitors.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Expressions that work | 11 | 8 | 8 | 11.1 | Met | Lab browser check, 22 December 2026 |
| Core movements that work | 11 | 12 | 12 | 11.1 | Met | Lab browser check and logic tests, 22 December 2026 |
| Folding rounds in a row that end where they started | 11 | 20 | 20 | 11.1 | Met | Lab browser check, 22 December 2026 |
| Overlapping parts while it folds | 11 | 0 | 0 | 11.1 | Met | 188 pairs of parts at 51 moments, 22 December 2026 |
| Download size, compressed (KB) | 11 | At most 2,048 | 209 | 11.1 | Met | Measured from the built site, 22 December 2026 |
| Frames a second on a desktop computer | 11 | 60 | 132 | 11.1 | Met | 10 seconds of movement on one computer with a graphics card, 22 December 2026 |
| Frames a second on a real phone | 11 | 30 | - | 0.0 | Not evaluated |  |
| Links or buttons the robot covers for good | 11 | 0 | 0 | 11.1 | Met | Every page scrolled to its end at two widths, 22 December 2026. Before the fix, it covered the last link on wide pages |
| New questions that lead to the right page | 11 | 18 of 20 | 11 | 6.8 | Below target | 20 questions in two languages that were not used to improve the guide, 22 December 2026 |

Gates, which no score can replace:

- Met: What a visitor types is not sent anywhere. 40 questions caused 0 requests on 22 December 2026.
- Met: A visitor can put it away, and it stays away. Checked in a browser before every release.
- Met: The guide works without 3D graphics, and the robot keeps still when less motion is asked for. Browser checks passed on 22 December 2026.
- Met: The look follows the approved picture. Version 3.1 of the picture is the only reference.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Speed on a real phone is not known | So far it has run only in a phone-sized window on a computer | Open the site on one iPhone and one Android phone and record 10 seconds of movement | Both phones reach 30 frames a second, or the robot is made lighter | Open |
| 9 of 20 new questions did not reach the right page | The guide compares words and misses other ways to ask, such as single Chinese characters | Add more everyday words for every page, then test with 20 questions written by somebody else | At least 18 of the 20 new questions lead to the right page | Open |

Delivery, 85 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The robot's README explains how to start the Lab, what each file does, the requirements and four limits. Separate notes describe the arms, the fold and the site version. |
| Reproducibility | 20/20 | All code, the 3D library and the saved arm paths are in the repository. A fixed starting number replays the same behavior, and the tests passed from a new copy. |
| Testing | 20/20 | 20 logic tests and 34 Lab checks passed on 22 December 2026, together with the robot checks on the site. GitHub now runs all of them for every change. |
| Business value | 8/20 | It is finished and on every page of this site, which earns 8 of the 12 points for use and a finished result. No visitor's use is on record, and neither a benefit nor opinions have been collected. |
| Security | 15/15 | It uses no outside service, stores only whether it is put away and folded, and sends nothing. The only library is included with its license. |
| Maintainability | 7/10 | The changelog and contributing notes cover it, and a later model can replace this one if it keeps the same part names. It has no numbered release of its own yet. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | It is on every page, but no visitor's use of it is on record | Ask 5 people to find a project with XL-01's help, and note what they typed and where they landed. | 5 dated trials are summarized on this page |
| Business value | -4 | It was not measured whether visitors find pages faster with it | In the same trial, time the search for one project with XL-01 and one with the menu. | Both times are on this page |
| Business value | -4 | No opinions from visitors have been collected | Ask the same 5 people whether the robot helped, and whether it was in the way. | The answers and the changes made are recorded |
| Maintainability | -3 | The current version is not a numbered release yet | Publish version 3.1.0 on GitHub after this page is approved. | Version 3.1.0 is on the releases page |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
