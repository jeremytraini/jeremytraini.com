# Captcha footage

Everything in `public/images/captcha/` was made on one Mac. No people, pets or places in it are real.

| What | How it was made |
| --- | --- |
| The living room | Modelled and rendered in Blender, then edited into a photo with FLUX.3 Image Klein |
| The yard | One FLUX.3 picture. The heat and laser views are made from it, so all three line up |
| Where the parcel lands | Close-ups of the yard, edited with FLUX.3 to add the parcel, then edited again for how it ends |
| Clips | LTX-2.3 between a first and a last picture, where one is an edit of the other |
| The vacuum, the paint it spreads, the trampoline and the roof | Drawn by the site |

The 3D models, textures and lighting in the room are from [Poly Haven](https://polyhaven.com) (CC0). The letters on the footage are a 5 × 7 dot font drawn for this site.

## What makes a question work

- One sharp, ordinary-looking photo under a normal captcha grid.
- A real thing done completely seriously: a video review, a cleaning report, a delivery notification.
- It does exactly what you asked, and that is the problem.
- The camera is somewhere that device would really have one.

## Changing a landing

Each spot in `components/captcha/drone.ts` has a picture before (`drone/{id}.webp`), a clip that starts as the parcel touches down (`drone/{id}.mp4`) and its last frame (`drone/{id}-end.webp`), which stands in when the clip can't play. `parcel` says where in the picture the falling parcel has to end up to meet the clip.

## Changing the room

`data/captcha-floor.json` marks each cell of the floor as open (`.`), blocked (`#`) or wet paint (`p`). If something in the room moves, update it, or the vacuum will drive through it.

`export.mjs` downloads the saved answers. See the main README.
