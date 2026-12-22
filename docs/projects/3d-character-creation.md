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
## Project evaluation

**Attention. Performance 33, delivery 73, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

Goal: Build one 3D character that looks the same from every side and can be used in every video.

Taken from the project's test records. They set no weights, so every measure counts the same.

| Measure | Weight | Target | Measured | Points | Result | Evidence |
|---|---:|---|---|---:|---|---|
| Views rendered around the character | 17 | 24 | 24 | 16.7 | Met | Rendered again on 16 December 2026 |
| Speaking test completed | 17 | 1 | 1 | 16.7 | Met | First test on 3 December 2026 |
| Known faults visible from the side | 17 | 0 | 2 | 0.0 | Below target | The bow tie floats in front of the fur, and the faces look flat |
| Matches the approved concept picture | 17 | Every listed feature present | - | 0.0 | Not evaluated | No feature list was written or checked |
| Model structure is sound | 17 | No broken or overlapping surfaces | - | 0.0 | Not evaluated | The structure has not been inspected |
| Every expression renders without a fault | 17 | 16 of 16 | - | 0.0 | Not evaluated | Expressions exist, but no check of all 16 was recorded |

Gates, which no score can replace:

- Met: The model renders from every side. 24 of 24 views.
- Met: The character can speak. First speaking test on 3 December 2026.

| Gap | Cause | Corrective action | Done when | Status |
|---|---|---|---|---|
| Two faults are visible from the side | The bow tie is not attached to the body, and the faces were drawn for a front view | Attach the bow tie and draw side views | The 24 views show no fault | Open |
| Likeness was not checked | The approved features were not written down | List the features and compare them with the renders | Every feature is marked as present or fixed | Open |
| Model structure was not inspected | The work was judged by pictures only | Run Blender's mesh checks | The report shows no broken or overlapping surface | Open |
| No record for all 16 expressions | There is no automatic render check | Add a script that renders every expression | 16 of 16 pictures are checked | Open |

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
