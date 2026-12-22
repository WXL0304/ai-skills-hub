# 3D character creation

Turns AI concept pictures into a 3D owl with fur, expressions and movements.

## Business problem

AI pictures of one character never match exactly, so they cannot be used for a film.

## Solution

Use AI pictures to choose a design, then build it once as a 3D model in code.

## Architecture

A Python script builds the body, fur, glasses and wings in Blender. Expressions are pictures placed on the head, and movements are numbers that change over time.

## Workflow

- Draw concept pictures
- Choose one design
- Build the 3D model
- Add fur
- Add faces and movements
- Test it speaking

## Test results

- 3 December 2026: first concept pictures at 1:01 PM and first speaking test at 6:49 PM
- 16 December 2026: 24 views rendered in 4 minutes 14 seconds

## Business impact

One character can host every new video without being drawn again.

## Limitations

- From the side, the bow tie floats in front of the fur
- The owl cannot walk

## Future improvements

- Attach the bow tie to the body
- Draw side views of the faces

## Technology

Python, Blender, Stable Diffusion XL

## Test status

Partially Tested. 2026-12-16: the model script was run again and rendered 24 views. Expressions and movements come from the renders of 2026-12-03.

<!-- self-check:start -->
## Self-check

**73 of 100. Pass line: 75. Below the line** (checked 2026-12-22).

A mistake is visible in the picture and can be corrected before the character is used. The line starts at 75 for every project.

| Area | Score | Met | Missing |
|---|---:|---|---|
| Documentation | 15/15 | Every production step explained 5, Guide to making your own 4, Mistakes and fixes recorded 3, Limits stated 3 | - |
| Reproducibility | 15/20 | Tools listed 5, A new render from the saved files completed 10 | Script or sample files public 5 |
| Testing | 14/20 | A dated, measured test render 6, Every planned view or frame rendered 8 | An automatic check after every render 6 |
| Business value | 10/20 | The owl is the host of the 3D explainer videos. | More evidence of real use 10 |
| Security | 15/15 | No secrets, personal paths or private terms on the page 7, Rights stated 3, Made on a local computer 5 | - |
| Maintainability | 4/10 | Built once and used again 2, Next steps listed 2 | Changelog 3, Versioned release 3 |

Must pass, whatever the total:

- Met: The model renders from every side. 24 of 24 views on 16 December 2026.
- Met: The character can speak. First speaking test on 3 December 2026.

Room to improve:

- Add a script that renders every expression and compares it with the approved picture (+6)
- Publish a simple version of the model script (+5)
- Start a changelog (+3)
- Number each version of the character (+3)
- Business value: use the character in a second kind of product, such as a cover or stickers
- Model: attach the bow tie to the body
- Faces: draw side views

[How projects are scored](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
