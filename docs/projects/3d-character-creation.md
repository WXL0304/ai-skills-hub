# 3D character creation

Two 3D characters made with AI: an owl with fur that hosts films, and a small robot that guides visitors on this site.

## Business problem

AI pictures of one character never match exactly, and a picture cannot move or answer a visitor.

## Solution

Settle the look with pictures, then build each character once as a 3D model in code.

## Architecture

A Python script builds the owl in Blender, where its movements are rendered as film. The robot is made from simple shapes in JavaScript and drawn live with Three.js.

## Workflow

- Settle the look
- Build it from simple shapes
- Add fur or worn paint
- Add faces and movements
- Test it
- Put it to work

## Test results

- 3 December 2026: first concept pictures at 1:01 PM and first speaking test at 6:49 PM
- 16 December 2026: 24 views rendered in 4 minutes 14 seconds
- 23 December 2026: 546 pairs of the robot's parts checked while it folds, none overlap

## Business impact

The owl hosts two public films, and the robot greets visitors on every page of this site.

## Limitations

- From the side, the bow tie floats in front of the fur
- The owl cannot walk
- The robot matches words and does not understand a sentence

## Future improvements

- Attach the bow tie to the body
- Draw side views of the faces
- Measure the robot on real phones

## Technology

Python, Blender, Stable Diffusion XL, Three.js, JavaScript

## Test status

Partially Tested. Owl, 2026-12-16: the model script was run again and rendered 24 views. Robot, 2026-12-23: 20 logic tests and 36 Lab checks passed, but it was not tried on a real phone.

<!-- self-check:start -->
## Published on YouTube

The owl hosts both of these public films and also appears on their covers.

YouTube Studio records up to 2026-12-21:

- [Direct air capture: a very late carbon vacuum](https://youtu.be/h3E_JB4Gw8Q) (5:46, 2026-12-09): 24 views, 55.4% watched, cover opened 5.1% of the time
- [Airlines need 200 million carbon credits](https://youtu.be/LBnNlxs_KDU) (6:03, 2026-12-04): 14 views, 35.7% watched, cover opened 7.3% of the time

## Project evaluation

**Attention. Performance 33, delivery 75, pass line 75** (each out of 100, evaluated 2026-12-22, next 2027-01-22).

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

Delivery, 75 of 100:

| Area | Score | Reason |
|---|---:|---|
| Documentation | 15/15 | This page explains the six production steps, gives a guide to making your own, records three mistakes with their fixes, and lists three limits. |
| Reproducibility | 15/20 | The tools are listed, and on 16 December 2026 the saved model script produced all 24 views again. Other people cannot repeat it, because the script is not public. |
| Testing | 14/20 | The render has a date and a time, 4 minutes 14 seconds, and all 24 planned views were finished. The 16 expressions are checked only by eye, so a later change could break one unnoticed. |
| Business value | 12/20 | The owl hosts two films that are public on YouTube and appears on their covers. That earns the full 12 points for use and result. The benefit over drawing each picture and the opinion of other people have not been recorded. |
| Security | 15/15 | The privacy check of 22 December 2026 found nothing on this page. The rights are stated, and both the concept pictures and the model were made on a local computer. |
| Maintainability | 4/10 | The character was built once and is used again, and the next steps are listed. There is no changelog or version number, although the eyes were already replaced once. |

Where points were lost, and how to win them back:

| Area | Points | Why | Improvement | Done when |
|---|---:|---|---|---|
| Reproducibility | -5 | The model script is private | Publish a simple version that builds the body, glasses and one expression, without the finished owl's exact design. | Another person builds the figure by following the README |
| Testing | -6 | The expressions are checked only by eye | Write a script that renders all 16 expressions from the same camera and marks any picture that differs from the approved one. | 16 of 16 pictures are compared, and a change made on purpose is found |
| Business value | -4 | The benefit over drawing each picture was not measured | Make the same 5 poses with the model and with an AI picture tool. Compare the time and count the changed features. | The time and the count for both methods are on this page |
| Business value | -4 | No opinion from other people has been collected | Show 5 people the happy, sad and surprised faces without labels and ask which feeling they see. | The share of correct answers is recorded, and unclear faces are redrawn |
| Maintainability | -3 | Changes are not recorded in one place | Start a changelog. For each change to the character, write the date, what changed and why, beginning with the changes already known. | Every later change has a dated entry |
| Maintainability | -3 | The versions of the character are not numbered | Number the glass-eye owl 1.0 and the drawn-eye owl 2.0, and keep an unchanged copy of each. | Every new picture names the version it used |

[How projects are evaluated](https://wxl0304.github.io/projects/#self-check)
<!-- self-check:end -->
