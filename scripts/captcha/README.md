# Captcha footage

Everything in `public/images/captcha/` was made on one Mac. No people, pets or places in it are real.

| What | How it was made |
| --- | --- |
| Snapshots | FLUX.3 Image Klein. Each situation starts from one empty picture from one camera, and everything else is an edit of that picture, so the angle, light and room always match |
| The vacuum's nine cameras | A room and a hallway modelled in Blender, each rendered from eight cameras around the rim of one vacuum on the floor, then edited into photos |
| Things that pile up (visitors, loot, the dust bin, passengers) | Added to the empty scene one at a time with FLUX.3, then cut back out by comparing with the empty scene |
| Clips | LTX-2.3 between a first and a last picture, where the last picture is an edit of the first |
| Driving up to something | A zoom on one picture, then a generated clip once it has arrived |

Every picture then goes through the same cheap camera: scaled down, over-sharpened, washed out, noisy and badly compressed. The vacuum's also get the dark round edge of its lens.

The 3D models, textures and lighting in the room are from [Poly Haven](https://polyhaven.com) (CC0). The letters on the footage are a 5 × 7 dot font drawn for this site.

## The rule

One device has to be able to film everything in a question. Either the squares are its cameras at one moment, with the camera's name on each (the vacuum), or they are one camera over time, with a clock on each (everything else). Squares are listed in clock order, and the result always happens after the last of them.

## Adding a picture

1. Make a 240 × 240 snapshot and save it as `public/images/captcha/{round}/tile-{id}.webp`.
2. Add `[id, what is in it]` to the round in `lib/captcha.ts`, in the order of the clocks.
3. Add what happens if it's picked to `components/captcha/stories.ts`, plus a 400 × 400 clip (`{round}/{id}.mp4`) or cut-out (`{round}/in-{id}.webp`, full frame, transparent) if the story needs one.

Leave text out of generated pictures. The player writes the camera name and clock on results, and the export script stamps them on the squares.

## What worked

- Ask for one change to an existing picture instead of describing the whole scene again.
- Never name the thing holding the camera. Write "robot" and the model puts a second robot in front of you.
- Check each snapshot at the size it's shown. If it isn't obvious in half a second at 95 pixels wide, replace it.

`export.mjs` downloads the saved answers. See the main README.
