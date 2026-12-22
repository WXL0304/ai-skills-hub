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

YouTube Studio records up to 2026-12-21:

- [Blue carbon: why mangrove credits cost more](https://youtu.be/Y8dny1hTnD0) (3:30, 2026-12-17): 5 views, 59.9% watched, cover opened 4.0% of the time
- [Biochar: the fire that stores carbon](https://youtu.be/4vkdjvkf3wg) (3:57, 2026-11-26): 12 views, 31.6% watched, cover opened 3.4% of the time
- [Biochar in short, for phones](https://youtu.be/9m_-ToDUrvM) (0:43, 2026-11-26): 38 views, 66.6% watched, cover opened 1.3% of the time
- [Introduction to the series](https://youtu.be/vCN1N9F1X7w) (0:36, 2026-11-26): 27 views, 79.1% watched, cover opened 2.0% of the time
- [The gas that leaks from closed coal mines](https://youtu.be/9Ylm649nnsg) (3:54, 2026-11-25): 35 views, 51.3% watched, cover opened 4.1% of the time
- [Rice methane: how farmers cut emissions](https://youtu.be/UP_TN3bm6T0) (4:00, 2026-11-25): 40 views, 46.9% watched, cover opened 8.8% of the time
- [Reforestation: from coal mine to forest](https://youtu.be/S5G1y99rnPs) (3:16, 2026-11-24): 14 views, 26.1% watched, cover opened 2.7% of the time
- [REDD+: paying to keep rainforests](https://youtu.be/7toDc5vO0iE) (3:07, 2026-11-23): 11 views, 62.5% watched, cover opened 5.5% of the time
- [Small hydropower and carbon credits](https://youtu.be/4UOlJzviggU) (3:05, 2026-11-21): 14 views, 40.5% watched, cover opened 2.1% of the time
- [Clean cookstoves and carbon credits](https://youtu.be/hkopAF2pPps) (3:34, 2026-11-21): 23 views, 29.7% watched, cover opened 3.2% of the time
- [Coal mine methane](https://youtu.be/rCmOOwy8jSA) (3:55, 2026-11-20): 166 views, 40.9% watched, cover opened 8.9% of the time
- [Can rock dust remove carbon?](https://youtu.be/5_TCqVAbdCk) (3:44, 2026-11-19): 24 views, 28.5% watched, cover opened 2.1% of the time
- [What is a carbon market?](https://youtu.be/9CJYMe7TnIQ) (2:17, 2026-11-18): 53 views, 43.1% watched, cover opened 8.1% of the time

## Project evaluation

**On track. Performance 78, delivery 93, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Publish correct explainer videos that people choose to open and keep watching, without paid tools.

The YouTube records of the published videos are the standard. The three measures count the same. Production checks are gates.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Views for each video | 33 | 100 | 35.5 | 11.8 | Below target | 462 views of 13 videos. The target is the point from which YouTube calls the opening rate more stable |
| Share of a video that was watched | 33 | 40% | 42.2% | 33.3 | Met | Average percentage viewed, weighted by views and length. An industry guide suggests about 30% for videos of 6 to 9 minutes and more for shorter ones |
| How often a shown cover was opened | 33 | 3.5% | 5.1% | 33.3 | Met | 3,031 times shown. The target is the channel's own result of November 2026; YouTube gives 2% to 10% as usual |

Gates, which no score can replace:

- Met: No layout or timing warning is left. 0 warnings in the render of 16 December 2026.
- Met: Planted errors are caught. 4 of 4 kinds found in the tests.
- Met: Every published video has subtitles in three languages. 13 of 13: English, Chinese and Spanish.
- Met: One storyboard gives every planned version. 4 of 4 videos on 16 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| 35.5 views for each video, below 100 | The covers were shown only 3,031 times; three videos have fewer than 13 views | Give the five least viewed videos a title that answers a search question, link them from the most viewed one, and compare after 28 days | The average reaches 100 views | Open |
| Accuracy of the statements was not measured | The storyboard has no field for a source | Add a source to every factual line and count them in the check | The report shows 100% of factual lines with a source | Open |

Delivery, 93 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | The README gives the commands, explains how one storyboard becomes four pages, links to a finished sample, and states that the public version has no sound or MP4 export. |
| Reproducibility | 20/20 | It needs only Python 3.10. The storyboard and its finished output are both included, and a test confirms that they still match. |
| Testing | 20/20 | 5 of 5 automated tests passed on 22 December 2026. They build every version and confirm that four kinds of planted error are found. GitHub runs them after every change to the main version. |
| Business value | 13/20 | 13 videos made with the 2D method are public on YouTube, published from 18 November to 17 December 2026. That earns the full 12 points for use and result. One viewer wrote that a video was useful, which earns 1 of the 4 points for feedback. The time saved has not been measured. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing. The finished pages load no outside files, and text is made safe before it is shown. The license and the automatic tests' read-only access are stated. |
| Maintainability | 10/10 | Version 1.0.0 is released with a changelog. The contributing notes say which tests to run, and generated files stay out of the repository except for the chosen sample. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Business value | -4 | The time saved was not measured | Change one sentence in all four versions, once with this workflow and once in a normal video editor. Time both. | Both times are on this page |
| Business value | -3 | Only one viewer has written a comment | Show the video to at least 5 people. Ask each to repeat the main point and name one unclear scene. | The answers and the changes made are recorded |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
