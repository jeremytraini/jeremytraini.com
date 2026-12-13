# Captcha footage

Everything in `public/images/captcha/` was made on one Mac. No people, pets or places in it are real. The robot is drawn live, and only its shape is a file.

| What | How it was made |
| --- | --- |
| The living room and the beach | One FLUX.3 Image Klein picture each, written to match real frames from home cameras and lifesaving drones |
| Mugshots | The cat first, then the same photo edited with FLUX.3 so the wall and the flash never change |
| Things out at sea | Cropped from the beach, moved to open water with FLUX.3, then cut out with SAM |
| Clips | LTX-2.3 from a first picture. The two question clips play forwards then backwards, so they repeat and nothing leaves its square |
| The robot arm (`robot/arm.bin`) | The manufacturer’s own CAD, from [MuJoCo Menagerie](https://github.com/google-deepmind/mujoco_menagerie) (Apache 2.0, licence next to the file), shrunk in Blender to one detailed version and one simple one |
| Boxes, text, arrests and the trip out to sea | Drawn by the site |

## What makes a question work

- One ordinary-looking picture under a normal captcha grid.
- A real thing done completely seriously: a video review, a mugshot, a shark being moved out to sea.
- It does exactly what you asked, and that is the problem.
- The camera is somewhere that device would really have one, and the picture is as bad as that camera really is.

## Making footage look real

Look at real frames from that kind of camera first, and put every draft next to them.

- **Home camera at night:** black and white, lit only from the lens. Near things are blown out, the corners are black, shadows are thin and hard, and the date is small, plain and white.
- **Lifesaving drone:** murky green water, low contrast, slightly tilted, and people are small.
- **Robot webcam:** a printed wood desk, a fabric office partition, one soft overhead shadow, a loose cable, dark corners.
- **Mugshot:** a cheap camera with the flash on, slightly soft.
- Put the finished clip through one low-bitrate encode before the real one.

## Changing what is in a square

`IN_SQUARE` in `intruder.ts` and `shark.ts` says what each of the sixteen squares holds, and `box` says where each thing is as a percentage of the picture. If a picture changes, update both, and the descriptions in `lib/captcha.ts`.

`export.mjs` downloads the saved answers. See the main README.
