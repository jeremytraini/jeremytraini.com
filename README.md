# JeremyTraini.com

This repository contains the code for my personal website, built to showcase my work, experience and approach to software engineering.

Access the website at [jeremytraini.com](https://jeremytraini.com).

## Features
- **The captcha**: Three questions ("Select every square with the cat", "Show the robot how to put an egg in the cup"), and you watch what happens because of what you picked. See [The captcha](#the-captcha).
- **Content in YAML**: Projects live in `data/projects.yaml` and the timeline in `data/experiences.yaml`.
- **Readable by AI agents**: `/llms.txt` and a Markdown version of every page (add `.md`, or send `Accept: text/markdown`), all built from the same YAML in `lib/markdown.ts`.
- **Private repo requests**: Project pages link to a prefilled email, and the repository includes the API route used to grant access.

## Tech Stack
- **Next.js 16** and **React 19**
- **TypeScript**
- **Plain CSS**, in `app/globals.css`

## Running Locally
This project uses Yarn.

```bash
yarn install
yarn dev
```

The app will then be available at [http://localhost:3000](http://localhost:3000).

Before opening a pull request, run `yarn lint` and `yarn typecheck`.

## Environment Variables
If you want to run the optional private-repository access flow locally, create a `.env` file with:

```bash
REQUEST_ACCESS_CODE=example-code
GITHUB_TOKEN=github-token-with-repo-access
```

Nothing else on the site needs them.

## The captcha
Each visit has three questions, then a report, and it stops: the cat, one of the two cameras, and the robot last. The round arrow starts again with the other camera.

| Question | Seen through | What happens |
| --- | --- | --- |
| Select every square with the cat | A photo | A video review overrules you by one hair |
| Select every square with the intruder | A home camera at night | Whatever you picked is arrested and has its mugshot taken. The burglar behind the curtains makes themselves a cup of tea |
| Select every square with a shark | A lifesaving drone | Whatever you picked is moved 1 km out to sea |
| Show the robot how to put an egg in the cup | A webcam on a robot’s desk | You drag the egg and the arm follows. Then the camera backs away from a building full of robots copying exactly what you did |

- `lib/captcha.ts` holds the questions. Each is one photo under a 4 × 4 grid, except the robot.
- `components/captcha/Screen.tsx` plays a scene. It draws each frame at 640 × 640, puts the camera's text on top, then squeezes it through a JPEG so the text picks up the same compression as the picture. The text and detection boxes are in `overlay.ts`.
- `components/captcha/intruder.ts` is the home camera: what is in each square, and the mugshots of whatever gets arrested.
- `components/captcha/shark.ts` is the beach drone: each thing on the beach is a cut-out, so any mix of squares can end up out at sea together.
- `components/captcha/CatReplay.tsx` is the video review.
- `components/captcha/robot/` is the robot, in three.js, which only downloads once someone is past the first question. `Teach.tsx` is the dragging and the timing, `lesson.ts` turns a recording into what happens to the egg, `arm.ts` works out the joints, and `world.ts` draws the building. Every robot does the same thing at once, so each part has one position that the graphics card reuses for every cubicle.
- If a browser can’t draw the robot, the other camera is asked instead.

There are no wrong answers, so nobody can get stuck. With reduced motion on, each round goes straight to how it ends.

**Reading the answers.** Every answer is posted to `/api/captcha`, which checks it and appends it to a Redis list. No IP address, user agent or cookie is stored with it. For the robot, the answer is where the egg ended up and the path it took. To switch storage on, add an Upstash Redis store to the project in Vercel (Storage > Create > Upstash for Redis), which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`, then redeploy. To download the answers:

```bash
node --env-file=.env scripts/captcha/export.mjs > answers.jsonl
```

Until a store is connected, answers only go to analytics, as `captcha_answer` events.

**Making new footage.** See [scripts/captcha/README.md](scripts/captcha/README.md).

## Feedback
If you spot an issue or have feedback, feel free to open an issue or reach out directly.

Thanks for checking out my codebase.
