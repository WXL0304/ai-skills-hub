# Talking figure: a small 3D scene you can render yourself

A plain blue figure sits at a desk and says one line. It shows the method behind the [3D character](https://wxl0304.github.io/projects/3d-character-creation/) and [3D host video](https://wxl0304.github.io/projects/3d-host-explainer-video/) projects: the model is built by a script, the mouth follows the loudness of the voice, and every rendered frame is checked. The owl from the films is not included.

## What you need

- [Blender](https://www.blender.org/download/), free. Tested with version 5.3 on Windows
- [ffmpeg](https://ffmpeg.org/), only to join the frames into a film

No graphics card is required.

## Render it

Run these in this folder. If `blender` is not found, write the full path to the program.

```
blender -b -P scene.py -- frames
blender -b --python-exit-code 1 -P check.py -- frames
ffmpeg -framerate 30 -i frames/f%04d.jpg -i assets/line.mp4 -pix_fmt yuv420p film.mp4
```

The first command writes 115 pictures of 640 by 360. It took about 2 and a half minutes on 22 December 2026. To try a few frames first, add the first and last number: `blender -b -P scene.py -- frames 0 10`.

The second command must end with `115 frames checked, 0 with a problem`. It reports a frame that is missing, black or empty, and a cup that is not white. The cup is there because long renders in the real studio once turned a white cup black.

## Change it

- **Another line:** put your own recording in `assets` and change `VOICE` in `scene.py`. The number of frames follows its length.
- **Another figure:** edit `build()` in `scene.py`. If you move the cup or the camera, change `CUP` in `check.py`.

## Files

| File | What it is |
|---|---|
| `scene.py` | Builds the figure and renders the frames |
| `check.py` | Checks the frames |
| `assets/line.mp4` | "Hello. I am a test figure, and this is my only line." A computer voice, made with Kokoro |

The scripts are under the repository's MIT licence.
