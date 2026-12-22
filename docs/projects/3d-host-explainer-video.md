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
## Self-check

**73 of 100. Pass line: 75. Below the line** (checked 2026-12-22).

A mistake can be found by watching the film, and one shot can be rendered again. The line starts at 75 for every project.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | Every production step explained 5, Guide to making your own 4, Mistakes and fixes recorded 3, Limits stated 3 | - |
| Reproducibility | 15/20 | Tools listed 5, A new render from the saved files completed 10 | Script or sample files public 5 |
| Testing | 14/20 | A dated, measured test render 6, Every planned view or frame rendered 8 | An automatic check after every render 6 |
| Business value | 10/20 | A film of 5 minutes 46 seconds was finished with the same host and studio. | More evidence of real use 10 |
| Security | 15/15 | No secrets, personal paths or private terms on the page 7, Rights stated 3, Made on a local computer 5 | - |
| Maintainability | 4/10 | Built once and used again 2, Next steps listed 2 | Changelog 3, Versioned release 3 |

Must pass, whatever the total:

- Met: The sample is complete, with voice and charts. 3 shots, 386 frames, 13 seconds.
- Met: Damaged shots are replaced. 4 shots with a black cup were rendered again.

Room to improve:

- Add a script that looks for missing, black or damaged frames (+6)
- Publish a small sample scene and script (+5)
- Start a changelog (+3)
- Number the versions of the studio and host (+3)
- Business value: record how much work a second film saves by using the same studio
- Speed: one second of the host takes about 3 minutes to render

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
