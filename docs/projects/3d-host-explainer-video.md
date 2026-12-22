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
## Project evaluation

**Attention. Performance 50, delivery 73, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Finish an explainer film with a 3D host who speaks naturally beside correct charts.

Taken from the project's render records. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Frames of the sample rendered | 17 | 386 | 386 | 16.7 | Met | Render of 16 December 2026 |
| Shots of a full film completed | 17 | 31 | 31 | 16.7 | Met | Film of 5 minutes 46 seconds, finished 9 December 2026 |
| Damaged shots left in the film | 17 | 0 | 0 | 16.7 | Met | Pictures checked by eye on 9 December 2026 |
| Beak movement matches the sound | 17 | Difference measured in every shot | - | 0.0 | Not evaluated | The beak follows loudness; the difference was never measured |
| Viewers find the movement natural | 17 | Rated by at least 3 viewers | - | 0.0 | Not evaluated | No viewer has been asked |
| Render time for one second of the host | 17 | A target must be set first | - | 0.0 | Not evaluated | About 3 minutes; there is no target to compare with |

Gates, which no score can replace:

- Met: The sample is complete, with voice and charts. 3 shots, 386 frames, 13 seconds.
- Met: Damaged shots are replaced. 4 shots with a black cup were rendered again.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Beak timing was not measured | The method uses loudness only | Compare the beak opening with the sound in each shot | A difference is recorded for every shot | Open |
| No viewer rating | Only the maker has judged the movement | Ask at least 3 viewers to rate the sample | The ratings and the comments are recorded | Open |
| Render time has no target | It was never set at the start | Set a target, then try fewer light samples | A test meets the target without visible noise | Open |

Delivery, 73 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 15/20 | Script or sample files public 5 |
| Testing | 14/20 | An automatic check after every render 6 |
| Business value | 10/20 | More evidence of real use 10 |
| Security | 15/15 | - |
| Maintainability | 4/10 | Changelog 3, Versioned release 3 |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
