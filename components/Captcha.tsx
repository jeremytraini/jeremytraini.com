"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import {
  airspaces, messages, pictures, scenes, screenIds, SCENE_SQUARES,
  type Airspace, type Answer, type Message, type ScreenId,
} from "@/lib/captcha";
import Drone, { flightPath } from "./captcha/Drone";
import PictureGrid, { type Tile } from "./captcha/PictureGrid";
import Reply from "./captcha/Reply";
import ScreenView, { screens } from "./captcha/Screens";

interface Wording {
  /** The prompt, split so the second half can be set larger. */
  ask: [string, string];
  thanks: string;
  skipped: string;
}

interface PictureWording extends Wording {
  id: string;
  /** Said when a wrong square is picked. Rounds without one are a matter of opinion. */
  objection?: string;
  missing?: string;
}

/* Each question teaches a different agent something a person knows and it does not.
   None of them can be failed: after two misses the answer is shown, or it moves on. */

const DRONE: Wording = {
  ask: ["Guide the drone safely", "to the blue tick"],
  thanks: "Thanks. That parcel had been circling since Tuesday.",
  skipped: "No problem. It has nine minutes of battery left.",
};

const SCREEN: Wording = {
  ask: ["One thing here is broken.", "Click on the bug"],
  thanks: "Thanks. My QA agent had already approved that one.",
  skipped: "Skipped. Shipping it, then.",
};

const REPLY: Wording = {
  ask: ["Click on the reply", "you would send"],
  thanks: "Thanks. My inbox agent was about to reply all.",
  skipped: "Left on read. Noted.",
};

const PICTURES: PictureWording[] = [
  {
    id: "vacuum",
    ask: ["Click on everything", "the vacuum should avoid"],
    thanks: "Thanks. My vacuum was two metres from the cat.",
    skipped: "No answer? Fine, it’ll guess.",
    objection: "Look again. Cleaning that up is its whole job.",
  },
  {
    id: "cat",
    ask: ["Click on every square with", "the cat"],
    thanks: "Thanks. The vacuum has stopped. The cat has not moved.",
    skipped: "No answer? Fine, it’ll guess.",
    objection: "That’s not the cat. Please hurry.",
    missing: "There’s more cat than that. Please hurry.",
  },
  {
    id: "meeting",
    ask: ["Click on every meeting that", "could have been an email"],
    thanks: "Thanks. My calendar agent is declining them now.",
    skipped: "None of them? You must be a manager.",
  },
  {
    id: "buy",
    ask: ["Click on every invention", "you would actually buy"],
    thanks: "Thanks. My shopping agent just ordered 400.",
    skipped: "None of them? Harsh. Noted.",
  },
  {
    id: "sandwich",
    ask: ["Click on everything that", "counts as a sandwich"],
    thanks: "Thanks. My lunch agent had already ordered the lasagne.",
    skipped: "None of them? Harsh. Noted.",
  },
  {
    id: "prod",
    ask: ["Click on everyone you would", "trust with production"],
    thanks: "Thanks, just in time. My deploy agent had shortlisted the goat.",
    skipped: "None of them? Wise.",
  },
];

type Task =
  | { kind: "pictures"; wording: PictureWording; tiles: Tile[]; sceneId?: string }
  | { kind: "drone"; wording: Wording; airspace: Airspace }
  | { kind: "screen"; wording: Wording; screenId: ScreenId }
  | { kind: "reply"; wording: Wording; message: Message; flipped: boolean };

const ROUND_COUNT = 3;
const TILE_COUNT = 9;
const MAX_MISSES = 2;
const MAX_MOVES = 80;

/** Small seeded generator, so a question stays put between renders. */
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: readonly T[], next: () => number) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function dealPictures(next: () => number): Task {
  const [wording] = shuffle(PICTURES, next);

  if (wording.id === "cat") {
    const [scene] = shuffle(scenes, next);
    const tiles = Array.from({ length: SCENE_SQUARES }, (_, i) => ({
      id: String(i + 1),
      alt: `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}${scene.squares.includes(i + 1) ? ", cat" : ""}`,
      match: scene.edge.includes(i + 1) ? null : scene.squares.includes(i + 1),
    }));
    return { kind: "pictures", wording, tiles, sceneId: scene.id };
  }

  const pool = shuffle(pictures[wording.id], next).map(([id, alt, match]) => ({ id, alt, match }));
  const right = pool.filter(({ match }) => match === true).slice(0, 3 + Math.floor(next() * 3));
  const rest = pool.filter(({ match }) => match !== true).slice(0, TILE_COUNT - right.length);
  return { kind: "pictures", wording, tiles: shuffle([...right, ...rest], next) };
}

/** Three questions, each of a different kind. */
function deal(seed: number): Task[] {
  const next = random(seed);
  const all: Task[] = [
    dealPictures(next),
    { kind: "drone", wording: DRONE, airspace: shuffle(airspaces, next)[0] },
    { kind: "screen", wording: SCREEN, screenId: shuffle(screenIds, next)[0] },
    { kind: "reply", wording: REPLY, message: shuffle(messages, next)[0], flipped: next() < 0.5 },
  ];
  return shuffle(all, next).slice(0, ROUND_COUNT);
}

/** How a question is named in a saved answer. */
function describe(task: Task): Pick<Answer, "round" | "shown"> {
  switch (task.kind) {
    case "pictures":
      return { round: task.wording.id, shown: task.sceneId ? [task.sceneId] : task.tiles.map(({ id }) => id) };
    case "drone":
      return { round: "drone", shown: [task.airspace.id] };
    case "screen":
      return { round: "screen", shown: [task.screenId] };
    case "reply":
      return { round: "reply", shown: [task.message.id] };
  }
}

/* The questions are random, so they are only dealt in the browser. */
const visitSeed = Math.floor(Math.random() * 2 ** 31);
const subscribe = () => () => {};

let visitId = "";

function save(answer: Omit<Answer, "visit" | "automated">) {
  visitId ||= crypto.randomUUID();
  const automated = navigator.webdriver === true;
  // Analytics cuts values off at 100 characters.
  const short = (ids: string[]) => ids.map((id) => id.replace(/^[a-z]+-0*/, "")).join(",").slice(0, 100);

  trackEvent("captcha_answer", {
    round: answer.round,
    shown: short(answer.shown),
    picked: short(answer.picked) || "none",
    attempt: answer.attempt,
    automated,
  });
  fetch("/api/captcha", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visit: visitId, automated, ...answer }),
  }).catch(() => {});
}

export default function Captcha() {
  const seed = useSyncExternalStore(subscribe, () => visitSeed, () => null);
  const [step, setStep] = useState(0);
  const [deals, setDeals] = useState(0);
  const [tries, setTries] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [settled, setSettled] = useState(false);
  const [message, setMessage] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);

  const done = step === ROUND_COUNT;
  const task = seed === null || done ? null : deal(seed + deals * 101)[step];
  const ready = settled || (picked.length > 0 && (task?.kind === "pictures" || task?.kind === "reply"));

  const clear = () => {
    setTries(0);
    setPicked([]);
    setSettled(false);
    startedAt.current = 0;
  };

  const advance = (text: string) => {
    setStep(step + 1);
    setMessage(text);
    clear();
    titleRef.current?.focus({ preventScroll: true });
  };

  const reset = () => {
    setStep(0);
    setDeals(deals + 1);
    setMessage("");
    clear();
  };

  const pick = (id: string, at: number) => {
    if (!task || settled) return;
    startedAt.current ||= at;

    if (task.kind === "pictures") {
      // An objection is settled by changing the answer; the thanks from the last round can stay.
      if (tries > 0) setMessage("");
      setPicked(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]);
      return;
    }

    if (task.kind === "reply") {
      setPicked([id]);
      return;
    }

    const picks = [...picked, id].slice(-MAX_MOVES);
    setPicked(picks);

    if (task.kind === "drone") {
      const obstacle = task.airspace.avoid[id];
      const landed = flightPath(task.airspace, picks).at(-1) === task.airspace.goal;
      setSettled(landed);
      setMessage(landed ? "Landed." : obstacle ? `Careful, that’s ${obstacle}. Go around.` : "");
      return;
    }

    const { bug, why } = screens[task.screenId];
    if (bug.includes(id)) {
      setSettled(true);
      setMessage(`Found it. ${why}`);
    } else if (picks.length >= MAX_MISSES) {
      setSettled(true);
      setMessage(`It was this one. ${why}`);
    } else {
      setMessage("That one’s fine. Try something else.");
    }
  };

  const submit = (at: number) => {
    if (!task) return;

    save({
      ...describe(task),
      picked,
      attempt: tries + 1,
      ms: startedAt.current ? Math.round(at - startedAt.current) : 0,
    });

    const { wording } = task;
    if (!ready) return advance(wording.skipped);
    if (task.kind !== "pictures" || !task.wording.objection) return advance(wording.thanks);

    const wrong = task.tiles.some(({ id, match }) => match === false && picked.includes(id));
    const missed = task.tiles.some(({ id, match }) => match === true && !picked.includes(id));
    if (!wrong && !missed) return advance(wording.thanks);
    if (tries + 1 >= MAX_MISSES) return advance("Close enough. It already went ahead.");

    setTries(tries + 1);
    setMessage(wrong ? task.wording.objection : (task.wording.missing ?? "There’s at least one more."));
  };

  return (
    <section className="captcha" aria-labelledby="captcha-title" aria-describedby="captcha-note">
      <p id="captcha-note" className="visually-hidden">
        This captcha is optional. Nothing on this site is behind it, so people and AI agents can both
        ignore it.
      </p>
      <h2 id="captcha-title" className="captcha-prompt" ref={titleRef} tabIndex={-1}>
        <span>{done ? "Thanks for training" : (task?.wording.ask[0] ?? "One moment")} </span>
        <strong>{done ? "my first 10,000 hires" : (task?.wording.ask[1] ?? "Finding a question")}</strong>
      </h2>

      {done && (
        <Image
          className="captcha-stage"
          src="/images/captcha/army.webp"
          alt="Robots in blue lanyards standing in neat rows that fill an office"
          width={900}
          height={900}
          unoptimized
        />
      )}
      {!done && !task && <div className="captcha-stage" />}
      {task?.kind === "pictures" && (
        <PictureGrid key={`${deals}-${step}`} tiles={task.tiles} sceneId={task.sceneId} picked={picked} onPick={pick} />
      )}
      {task?.kind === "drone" && <Drone key={deals} airspace={task.airspace} picked={picked} settled={settled} onPick={pick} />}
      {task?.kind === "screen" && <ScreenView id={task.screenId} picked={picked} settled={settled} onPick={pick} />}
      {task?.kind === "reply" && <Reply message={task.message} flipped={task.flipped} picked={picked} onPick={pick} />}

      <p className="captcha-message" role="status">
        {done ? `${message} Not one has asked for equity.` : message}
      </p>

      <div className="captcha-actions">
        <button type="button" className="captcha-reset" onClick={reset} aria-label="Start again with new questions">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {done ? (
          <a href="#contact" className="captcha-next">Say hello</a>
        ) : (
          <>
            <span className="captcha-dots" role="img" aria-label={`Question ${step + 1} of ${ROUND_COUNT}`}>
              {Array.from({ length: ROUND_COUNT }, (_, i) => (
                <span key={i} data-current={i === step} />
              ))}
            </span>
            <button
              type="button"
              className={ready ? "captcha-next" : "captcha-next captcha-skip"}
              onClick={(event) => submit(event.timeStamp)}
            >
              {ready ? "Next" : "Skip"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
