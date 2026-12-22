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
## Published on YouTube

These 13 videos are public on YouTube. They use the 2D method: a written script, a computer voice and flat pictures that move. Each one has its own scene files, so they do not come from the single-storyboard tool.

- [Blue carbon: why mangrove credits cost more](https://youtu.be/Y8dny1hTnD0) (3:30, 2026-12-17)
- [Biochar: the fire that stores carbon](https://youtu.be/4vkdjvkf3wg) (3:57, 2026-11-26)
- [Biochar in short, for phones](https://youtu.be/9m_-ToDUrvM) (0:43, 2026-11-26)
- [Introduction to the series](https://youtu.be/vCN1N9F1X7w) (0:36, 2026-11-26)
- [The gas that leaks from closed coal mines](https://youtu.be/9Ylm649nnsg) (3:54, 2026-11-25)
- [Rice methane: how farmers cut emissions](https://youtu.be/UP_TN3bm6T0) (4:00, 2026-11-25)
- [Reforestation: from coal mine to forest](https://youtu.be/S5G1y99rnPs) (3:16, 2026-11-24)
- [REDD+: paying to keep rainforests](https://youtu.be/7toDc5vO0iE) (3:07, 2026-11-23)
- [Small hydropower and carbon credits](https://youtu.be/4UOlJzviggU) (3:05, 2026-11-21)
- [Clean cookstoves and carbon credits](https://youtu.be/hkopAF2pPps) (3:34, 2026-11-21)
- [Coal mine methane](https://youtu.be/rCmOOwy8jSA) (3:55, 2026-11-20)
- [Can rock dust remove carbon?](https://youtu.be/5_TCqVAbdCk) (3:44, 2026-11-19)
- [What is a carbon market?](https://youtu.be/9CJYMe7TnIQ) (2:17, 2026-11-18)

## Project evaluation

**On track. Performance 85, delivery 92, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Turn one storyboard into correct videos in every planned language and format, without paid tools.

Taken from the project's brief, its built-in quality check and the publishing rules for its videos. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Videos completed from one storyboard | 14 | 4 | 4 | 14.3 | Met | Test render, 16 December 2026 |
| Layout warnings | 14 | 0 | 0 | 14.3 | Met | Automatic report of the same render |
| Languages rendered | 14 | 2 (English and Chinese) | 2 | 14.3 | Met | Test film, 1 December 2026 |
| Screen formats rendered | 14 | 3 (wide, vertical and square) | 3 | 14.3 | Met | Test film, 1 December 2026 |
| Published videos with subtitles in three languages | 14 | 13 of 13 | 13 | 14.3 | Met | English, Chinese and Spanish; required by the publishing rules since 2 December 2026 |
| Paid services called | 14 | 0 | 0 | 14.3 | Met | All tools run on the local computer |
| Statements checked against a source | 14 | 100% | - | 0.0 | Not evaluated | Sources were checked while writing, but the checked statements were not counted |

Gates, which no score can replace:

- Met: No layout or timing warning is left. 0 warnings in the render of 16 December 2026.
- Met: Planted errors are caught. 4 of 4 kinds found in the tests.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Accuracy of the statements was not measured | The storyboard has no field for a source | Add a source to every factual line and count them in the check | The report shows 100% of factual lines with a source | Open |

Delivery, 92 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README gives the commands, explains how one storyboard becomes four pages, links to a finished sample, and states that the public version has no sound or MP4 export. |
| Reproducibility | 20/20 | It needs only Python 3.10. The storyboard and its finished output are both included, and a test confirms that they still match. |
| Testing | 20/20 | 5 of 5 automated tests passed on 22 December 2026. They build every version and confirm that four kinds of planted error are found. GitHub runs them after every change to the main version. |
| Business value | 12/20 | 13 videos made with the 2D method are public on YouTube, the first on 18 November and the latest on 17 December 2026. That earns the full 12 points for use and result. The time saved and the opinion of viewers have not been recorded. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing. The finished pages load no outside files, and text is made safe before it is shown. The license and the automatic tests' read-only access are stated. |
| Maintainability | 10/10 | Version 1.0.0 is released with a changelog. The contributing notes say which tests to run, and generated files stay out of the repository except for the chosen sample. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time saved was not measured | Change one sentence in all four versions, once with this workflow and once in a normal video editor. Time both. | Both times are on this page |
| Business value | -4 | No viewer opinion on these videos is recorded | Show the video to at least 5 people. Ask each to repeat the main point and name one unclear scene. | The answers and the changes made are recorded |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
