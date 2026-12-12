# Captcha footage

Everything in `public/images/captcha/` was made on one Mac. No people, pets or places in it are real.

| Round | How it was made |
| --- | --- |
| The cat | FLUX.3 Image Klein for the photo, then LTX-2.3 to make it move |
| The room | One 3D room modelled in Blender and rendered from nine cameras plus one on the ceiling, so every angle agrees. FLUX.3 then edits each render into a photo, using the render as the reference |
| The yard | One aerial photo from FLUX.3, edited into heat and night versions from the same reference. The LiDAR view comes from a real depth estimate (Depth Anything V2 Small). Each landing is an LTX-2.3 clip between two pictures |
| The truck | FLUX.3 and LTX-2.3 for the dashcam footage. The boxes and scores are real output from RT-DETRv2, run on every frame |

The 3D models, textures and lighting in the room are from [Poly Haven](https://polyhaven.com) (CC0).

## Changing it

- `data/captcha-room.json` holds where each thing sits in the ceiling picture, as fractions of its width. The vacuum steers by it, so update it if a picture moves.
- `components/captcha/vacuum.ts` works in metres. The floor is 4.6 m square.
- The sixteen squares are numbered left to right, top to bottom. What is in each one is listed in `lib/captcha.ts`, which is also what the export uses for its labels.
- Give the video model a first and a last picture. With only a first picture it tends to wander off.
- Don't write "drone" in a prompt for footage from a drone. The model will put a drone in the shot.

`export.mjs` downloads the saved answers. See the main README.
