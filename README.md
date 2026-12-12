# JeremyTraini.com

This repository contains the code for my personal website, built to showcase my work, experience and approach to software engineering.

Access the website at [jeremytraini.com](https://jeremytraini.com).

## Features
- **The captcha**: Three questions each visit that an agent could learn from: fly a drone round a wedding, find the bug in an app, choose a reply. See [The captcha](#the-captcha).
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
The wording is in `components/Captcha.tsx`. Each visit gets three questions of different kinds:

| Kind | Where it lives |
| --- | --- |
| Guide the drone | `components/captcha/Drone.tsx`, with obstacles in `data/captcha.json` |
| Find the bug | `components/captcha/Screens.tsx` |
| Choose a reply | `data/replies.json` |
| Choose pictures | `data/captcha.json` |

Nobody can get stuck. After two misses the answer is shown or the captcha moves on, and every question can be skipped.

**Reading the answers.** Every answer is posted to `/api/captcha`, which checks it and appends it to a Redis list. No IP address, user agent or cookie is stored with it. To switch storage on, add an Upstash Redis store to the project in Vercel (Storage > Create > Upstash for Redis), which sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`, then redeploy. To download the answers:

```bash
node --env-file=.env scripts/captcha/export.mjs > answers.jsonl
```

Until a store is connected, answers only go to analytics, as `captcha_answer` events.

**Making new pictures.** They were rendered on a Mac with [mflux](https://github.com/mflux-community/mflux) and FLUX.3 Image Klein. Edit `scripts/captcha/prompts.py`, then:

```bash
cd scripts/captcha
uv venv && uv pip install mflux==0.24.0 pillow numpy scipy
.venv/bin/python generate.py renders
.venv/bin/python build.py renders ../..
```

`picks.py` lists the renders that were left out, which squares contain the cat, and what the drone has to avoid.

## Feedback
If you spot an issue or have feedback, feel free to open an issue or reach out directly.

Thanks for checking out my codebase.
