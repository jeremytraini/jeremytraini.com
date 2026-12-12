# JeremyTraini.com

This repository contains the code for my personal website, built to showcase my work, experience and approach to software engineering.

Access the website at [jeremytraini.com](https://jeremytraini.com).

## Features
- **The captcha**: Three questions ("Select a safe place to leave the parcel"), and you watch what happens because of what you picked. See [The captcha](#the-captcha).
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
Three questions in a random order, then a report, and it stops. The round arrow starts again.

| Question | Seen through | What happens |
| --- | --- | --- |
| Select every square with the cat | A photo | A video review overrules you by one hair |
| Select every square the vacuum should avoid | A camera on the living room ceiling | The cat tips over some paint, then the vacuum cleans the whole floor with it, apart from exactly the squares you picked |
| Select a safe place to leave the parcel | The delivery drone's own camera | It checks the spot with every sensor it has, then leaves the parcel there |

- `lib/captcha.ts` holds the questions. Each is one photo under a 4 × 4 grid.
- `components/captcha/Screen.tsx` plays a scene. It draws each frame at 640 × 640, writes the readings on top, then squeezes it through a JPEG so the text picks up the same compression as the picture.
- `components/captcha/drone.ts` is the delivery: where each square's parcel ends up, and the descent.
- `components/captcha/vacuum.ts` plans the cleaning run on a 16 × 16 floor (`data/captcha-floor.json`) and paints it, so every combination of squares plays out differently.
- `components/captcha/CatReplay.tsx` is the video review.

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
