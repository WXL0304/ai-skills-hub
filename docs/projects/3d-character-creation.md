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
