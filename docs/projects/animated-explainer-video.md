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
## Self-check

**89 of 100. Pass line: 75. Passed** (checked 2026-12-22).

A mistake can be found by watching the video and fixed with one edit and one new render. The line starts at 75 for every project.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | README 5, Quick start 4, Architecture or method described 3, Limits stated 3 | - |
| Reproducibility | 20/20 | Requirements stated 5, Sample data included 5, Tests pass from the repository files alone 10 | - |
| Testing | 20/20 | Automated tests exist 6, Automated tests pass 8, Tests run on GitHub 6 | - |
| Business value | 9/20 | It renders finished videos in English and Chinese. | More evidence of real use 11 |
| Security | 15/15 | No secrets, personal paths or private terms 7, License 3, Security policy 2, Read-only workflow permissions by default 3 | - |
| Maintainability | 10/10 | Changelog 3, Versioned release 3, Contributing notes 2, .gitignore 2 | - |

Must pass, whatever the total:

- Met: No layout or timing warnings. 4 videos from one storyboard on 16 December 2026, no layout warnings; the public sample has no timing problems.
- Met: Planted errors are caught. 4 of 4 kinds found in the tests.

Room to improve:

- Business value: use it for a real published topic and record viewer response
- Demo: add sound and MP4 export to the public version
- Content: add maps and timelines

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
