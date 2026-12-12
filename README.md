# JeremyTraini.com

This repository contains the code for my personal website, built to showcase my work, experience and approach to software engineering.

Access the website at [jeremytraini.com](https://jeremytraini.com).

## Features
- **The captcha**: A question about some footage ("Click on everything the vacuum should avoid"), then the result plays out live and depends on what you clicked. See [The captcha](#the-captcha).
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
There are four rounds, defined in `lib/captcha.ts` and played by the components in `components/captcha/`:

| Round | What happens next | Component |
| --- | --- | --- |
| The cat | A video review measures one hair that is over the line | `CatReplay.tsx` |
| The room | The vacuum drives around what you marked and into what you didn't | `RoomRun.tsx`, `vacuum.ts` |
| The yard | The drone lands where you clicked | `DroneLanding.tsx` |
| The truck | The car brakes for the traffic lights on the truck in front | `CarDrive.tsx` |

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
