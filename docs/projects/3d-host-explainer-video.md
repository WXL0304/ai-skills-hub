# 3D host explainer video

A 3D owl presents a topic from a news desk, with animated charts beside it.

## Business problem

Graphics alone can feel cold in a longer film, and filming a person again for every change is slow.

## Solution

A reusable 3D host speaks the script, while 2D charts show the numbers.

## Architecture

A local voice sets the timing. Its loudness drives the beak, a script adds expressions and cameras, Blender renders each shot, and FFmpeg adds charts and sound.

## Workflow

- Write the script
- Generate the voice
- Plan the performance
- Render the host
- Add the 2D charts
- Watch and approve

## Test results

- 16 December 2026: 386 frames of the host rendered in about 40 minutes
- 8 December 2026: 31 shots for a film of 5 minutes 46 seconds rendered in about 8 hours

## Business impact

The host and studio are built once and used again in every film.

## Limitations

- One second of the host takes about 3 minutes to render
- The beak follows loudness, not exact sounds

## Future improvements

- Make the sample in Chinese
- Reduce the rendering time

## Technology

Python, Blender, Kokoro, FFmpeg

## Test status

Partially Tested. 2026-12-16: three shots, 386 frames, rendered from a public heat pump example and joined with a voice and 2D charts into a 13-second sample.

<!-- self-check:start -->
## Published on YouTube

Both films are public on YouTube, with the owl as host and subtitles in three languages.

- [Direct air capture: a very late carbon vacuum](https://youtu.be/h3E_JB4Gw8Q) (5:46, 2026-12-09)
- [Airlines need 200 million carbon credits](https://youtu.be/LBnNlxs_KDU) (6:03, 2026-12-04)

## Project evaluation

**Attention. Performance 57, delivery 76, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Finish an explainer film with a 3D host who speaks naturally beside correct charts.

Taken from the project's render records and the publishing rules for its videos. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Frames of the sample rendered | 14 | 386 | 386 | 14.3 | Met | Render of 16 December 2026 |
| Shots of a full film completed | 14 | 31 | 31 | 14.3 | Met | Film of 5 minutes 46 seconds, published on YouTube on 9 December 2026 |
| Damaged shots left in the film | 14 | 0 | 0 | 14.3 | Met | Pictures checked by eye on 9 December 2026 |
| Published videos with subtitles in three languages | 14 | 2 of 2 | 2 | 14.3 | Met | English, Chinese and Spanish; required by the publishing rules since 2 December 2026 |
| Beak movement matches the sound | 14 | Difference measured in every shot | - | 0.0 | Not evaluated | The beak follows loudness; the difference was never measured |
| Viewers find the movement natural | 14 | Rated by at least 3 viewers | - | 0.0 | Not evaluated | No viewer has been asked |
| Render time for one second of the host | 14 | A target must be set first | - | 0.0 | Not evaluated | About 3 minutes; there is no target to compare with |

Gates, which no score can replace:

- Met: The sample is complete, with voice and charts. 3 shots, 386 frames, 13 seconds.
- Met: Damaged shots are replaced. 4 shots with a black cup were rendered again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Beak timing was not measured | The method uses loudness only | Compare the beak opening with the sound in each shot | A difference is recorded for every shot | Open |
| No viewer rating | Only the maker has judged the movement | Ask at least 3 viewers to rate the sample | The ratings and the comments are recorded | Open |
| Render time has no target | It was never set at the start | Set a target, then try fewer light samples | A test meets the target without visible noise | Open |

Delivery, 76 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | This page explains the five production steps, gives a guide to making your own, records three mistakes with their fixes, and lists three limits. |
| Reproducibility | 15/20 | The tools are listed, and on 16 December 2026 the saved files produced a new 386-frame sample. Other people cannot repeat it, because no script or scene file is public. |
| Testing | 14/20 | The test render has a date, a frame count and a time, and all 3 planned shots were finished. Damaged frames are found only by eye: a black cup reached 4 shots before it was noticed. |
| Business value | 13/20 | Two complete films with this host are public on YouTube, published on 4 and 9 December 2026. That earns the full 12 points for use and result. One viewer pointed out an unclear figure and a correction was published, which earns 1 of the 4 points for feedback. The work saved has not been measured. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing on this page. The rights are stated, and the voice, host and film are all made on a local computer. |
| Maintainability | 4/10 | The host and studio were built once and used again, and the next steps are listed. There is no changelog or version number, so an older look cannot be traced or restored with certainty. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Reproducibility | -5 | The scripts and scene are private | Publish a small scene with a plain test figure, one line of speech and the render script, without the private host model. | Another person renders the sample by following the README |
| Testing | -6 | Damaged frames are found only by eye | After each shot, let a script count the frames, look for black or empty pictures and compare the brightness of fixed props with a correct frame. | The script finds a missing frame and a black cup that were planted on purpose |
| Business value | -4 | The work saved by reusing the studio was not recorded | For the next film, log the hours for the script, performance, charts and checking apart from the render time. | Hours for the first and the next film can be compared |
| Business value | -3 | Only one viewer's comment has been used | Ask at least 5 viewers to compare the host with a version that shows charts only, for clarity and interest. | The ratings and comments are on this page |
| Maintainability | -3 | Changes are not recorded in one place | Start a changelog. For each change to the host and studio, write the date, what changed and why, beginning with the changes already known. | Every later change has a dated entry |
| Maintainability | -3 | The studio and host have no version number | Name the current files version 1.0, keep an unchanged copy, and write the version used beside each film. | An old shot can be rendered again with the version it used |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
