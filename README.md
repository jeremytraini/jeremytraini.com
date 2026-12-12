# JeremyTraini.com

This repository contains the code for my personal website, built to showcase my work, experience and approach to software engineering.

Access the website at [jeremytraini.com](https://jeremytraini.com).

## Features
- **The captcha**: A question about some camera footage ("Select everything the vacuum should avoid"), then you watch what happens because of what you picked. See [The captcha](#the-captcha).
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
Each visit gets one of three situations at random (never the one it had last time) and three questions about it. The round arrow deals a different situation.

| Situation | Questions | Seen through |
| --- | --- | --- |
| The cat | Who is my cat, what can't it bring in, when is it hungry, which squares is it in | A cat flap camera, a kitchen camera and a camera in the feeder |
| The robot vacuum | What should it avoid, where should it clean next, what should it pick up | Its own cameras: eight around the rim, one on top, one in the dust bin |
| The car | Who should it pick up, which are people, where should it park | Its own roof camera and a cabin camera |

- `lib/captcha.ts` holds the questions and every picture they can show. Most rounds draw nine at random from about twelve. One device has to be able to see all nine: either they are its cameras at one moment, or one camera over time with a clock on each square.
- `components/captcha/stories.ts` decides what happens next from what was picked: a few shots from the device's cameras and one line about how it went.
- `components/captcha/Footage.tsx` plays a story. It draws everything at 400 × 400 and 12 frames a second, writes the clock on top, then squeezes each frame through a low-quality JPEG, so the text picks up the same compression as the picture.
- `components/captcha/CatReplay.tsx` is the video review at the end of the sixteen-square round.

There are no wrong answers, so nobody can get stuck. With reduced motion on, each round goes straight to how it ends.

**Reading the answers.** Every answer is posted to `/api/captcha`, which checks it and appends it to a Redis list. No IP address, user agent or cookie is stored with it. To switch storage on, add an Upstash Redis store to the project in Vercel (Storage > Create > Upstash for Redis), which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`, then redeploy. To download the answers:

```bash
node --env-file=.env scripts/captcha/export.mjs > answers.jsonl
```

Until a store is connected, answers only go to analytics, as `captcha_answer` events.

**Making new footage.** See [scripts/captcha/README.md](scripts/captcha/README.md).

## Feedback
If you spot an issue or have feedback, feel free to open an issue or reach out directly.

Thanks for checking out my codebase.
