# 2D animated explainer video

Turns one storyboard into animated explainer videos with moving titles, diagrams and numbers.

## Business problem

Explainer videos in two languages and several aspect ratios normally mean repeated manual editing and paid tools.

## Solution

One storyboard file drives script, voice, animation, subtitles and checks for every language and format.

## Architecture

Storyboard JSON, local text to speech, a skia-python animation engine, FFmpeg compositing, then an automatic overflow and timing report.

## Workflow

- Write the script
- Build one storyboard file
- Generate local voices
- Render the animation
- Add subtitles
- Check layout and timing

## Test results

- 16 December 2026: one storyboard became 4 MP4 videos in 1 minute 49 seconds, with no layout warnings
- No paid API is called
- The public demo turns one storyboard into 4 animated pages and 2 subtitle files

## Business impact

A correction takes one edit and one render instead of four separate edits.

## Limitations

- Chinese voice needs an NVIDIA graphics card and several gigabytes of models
- No character on screen; the 3D host project covers that

## Future improvements

- Add maps and timelines
- Add more visual types to the public demo

## Technology

Python, skia-python, FFmpeg, Kokoro, IndexTTS

## Test status

Partially Tested. 2026-12-15: a 3-shot vertical video rendered from script to final check, in English and in Chinese. Earlier project records show a 30-second bilingual test film.

Repository: <https://github.com/WXL0304/ai-explainer-studio>

Demo: <https://wxl0304.github.io/demos/explainer.html>

<!-- self-check:start -->
## Project evaluation

**On track. Performance 83, delivery 89, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Turn one storyboard into correct videos in every planned language and format, without paid tools.

Taken from the project's brief and its built-in quality check. The brief sets no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Videos completed from one storyboard | 17 | 4 | 4 | 16.7 | Met | Test render, 16 December 2026 |
| Layout warnings | 17 | 0 | 0 | 16.7 | Met | Automatic report of the same render |
| Languages rendered | 17 | 2 (English and Chinese) | 2 | 16.7 | Met | Test film, 1 December 2026 |
| Screen formats rendered | 17 | 3 (wide, vertical and square) | 3 | 16.7 | Met | Test film, 1 December 2026 |
| Paid services called | 17 | 0 | 0 | 16.7 | Met | All tools run on the local computer |
| Statements checked against a source | 17 | 100% | - | 0.0 | Not evaluated | No count was kept during the tests |

Gates, which no score can replace:

- Met: No layout or timing warning is left. 0 warnings in the render of 16 December 2026.
- Met: Planted errors are caught. 4 of 4 kinds found in the tests.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Accuracy of the statements was not measured | The storyboard has no field for a source | Add a source to every factual line and count them in the check | The report shows 100% of factual lines with a source | Open |

Delivery, 89 of 100:

| Area | Score | Missing |
|---|---:|---|
| Documentation | 15/15 | - |
| Reproducibility | 20/20 | - |
| Testing | 20/20 | - |
| Business value | 9/20 | More evidence of real use 11 |
| Security | 15/15 | - |
| Maintainability | 10/10 | - |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
