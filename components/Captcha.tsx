"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
import { preload } from "react-dom";
import { trackEvent } from "@/lib/analytics";
import { pictures, scenes, SCENE_SQUARES, type Answer } from "@/lib/captcha";
import Tick from "./Tick";

interface Question {
  id: string;
  /** The question, split so the second half can be set larger. */
  ask: [string, string];
  /** Which agent it was for: "Thanks for training…" */
  agent: string;
  /** What that agent then did, under a picture of it. */
  result: string;
  /** Describes the picture. */
  alt: string;
}

/* One question, then straight to the joke. There are no wrong answers, so nobody can get stuck. */
const QUESTIONS: Question[] = [
  {
    id: "vacuum",
    ask: ["Click on everything", "the vacuum should avoid"],
    agent: "my robot vacuum",
    result: "Just in time. They’ve met.",
    alt: "A robot vacuum nose to nose with a large, unimpressed ginger cat",
  },
  {
    id: "cat",
    ask: ["Click on every square with", "the cat"],
    agent: "my robot vacuums",
    result: "They found the cat. They report to it now.",
    alt: "Rows of robot vacuums wearing lanyards, with a ginger cat sitting at the front",
  },
  {
    id: "landing",
    ask: ["Click on everywhere", "the drone could land"],
    agent: "my delivery drone",
    result: "It landed! I’ve written to the bride.",
    alt: "A delivery drone crash-landed on top of a wedding cake while the guests stare",
  },
  {
    id: "road",
    ask: ["Click on everything", "the car should stop for"],
    agent: "my self-driving car",
    result: "Great, it stopped. It’s been there since Tuesday.",
    alt: "A small self-driving car waiting at a crossing for a very long line of ducklings",
  },
  {
    id: "meeting",
    ask: ["Click on every meeting that", "could have been an email"],
    agent: "my calendar agent",
    result: "It cancelled them all. Now it’s lonely.",
    alt: "A small robot sitting alone at a huge empty boardroom table",
  },
  {
    id: "buy",
    ask: ["Click on every invention", "you would actually buy"],
    agent: "my shopping agent",
    result: "I wanted one goose lamp. These are geese.",
    alt: "A small house behind a mountain of parcels, with rows of white geese on the lawn",
  },
  {
    id: "sandwich",
    ask: ["Click on everything that", "counts as a sandwich"],
    agent: "my lunch agent",
    result: "It made me one. That was my laptop.",
    alt: "A robot in a chef’s hat proudly serving a sandwich with a laptop in it",
  },
  {
    id: "prod",
    ask: ["Click on everyone you would", "trust with production"],
    agent: "my hiring agent",
    result: "It went with the goat. Honestly, better than me.",
    alt: "A goat in a headset and lanyard at a keyboard, while every server behind it flashes red",
  },
];

const TILE_COUNT = 9;

interface Tile {
  id: string;
  alt: string;
}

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

/** Works through every question before repeating one. */
function deal(seed: number, turn: number): { question: Question; tiles: Tile[]; sceneId?: string } {
  const question = shuffle(QUESTIONS, random(seed))[turn % QUESTIONS.length];
  const next = random(seed + turn + 1);

  if (question.id !== "cat") {
    const tiles = shuffle(pictures[question.id], next).slice(0, TILE_COUNT);
    return { question, tiles: tiles.map(([id, alt]) => ({ id, alt })) };
  }

  const [scene] = shuffle(scenes, next);
  const tiles = Array.from({ length: SCENE_SQUARES }, (_, i) => ({
    id: String(i + 1),
    alt: `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}${scene.squares.includes(i + 1) ? ", cat" : ""}`,
  }));
  return { question, tiles, sceneId: scene.id };
}

const ending = (question: Question) => `/images/captcha/end-${question.id}.webp`;

/* The question is random, so it is only dealt in the browser. */
const visitSeed = Math.floor(Math.random() * 2 ** 31);
const subscribe = () => () => {};

let visitId = "";

function save(answer: Omit<Answer, "visit" | "automated">) {
  visitId ||= crypto.randomUUID();
  const automated = navigator.webdriver === true;
  const short = (ids: string[]) => ids.map((id) => id.replace(/^\D+0*/, "")).join(",");

  trackEvent("captcha_answer", {
    question: answer.question,
    shown: short(answer.shown),
    picked: short(answer.picked) || "none",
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
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);

  const dealt = seed === null ? null : deal(seed, turn);
  const size = dealt?.tiles.length ?? TILE_COUNT;
  const [small, large] = !dealt
    ? ["One moment", "Finding some pictures"]
    : done
      ? ["Thanks for training", dealt.question.agent]
      : dealt.question.ask;

  const pick = (id: string, at: number) => {
    if (!dealt) return;
    startedAt.current ||= at;
    preload(ending(dealt.question), { as: "image" });
    setPicked(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]);
  };

  const submit = (at: number) => {
    if (!dealt) return;
    save({
      question: dealt.question.id,
      shown: dealt.sceneId ? [dealt.sceneId] : dealt.tiles.map(({ id }) => id),
      picked,
      ms: startedAt.current ? Math.round(at - startedAt.current) : 0,
    });
    setDone(true);
    titleRef.current?.focus({ preventScroll: true });
  };

  const another = () => {
    setTurn(turn + 1);
    setPicked([]);
    setDone(false);
    startedAt.current = 0;
    titleRef.current?.focus({ preventScroll: true });
  };

  return (
    <section className="captcha" aria-labelledby="captcha-title" aria-describedby="captcha-note">
      <p id="captcha-note" className="visually-hidden">
        This captcha is optional. Nothing on this site is behind it, so people and AI agents can both
        ignore it.
      </p>
      <h2 id="captcha-title" className="captcha-prompt" ref={titleRef} tabIndex={-1}>
        <span>{small} </span>
        <strong>{large}</strong>
      </h2>

      {done && dealt ? (
        <Image className="captcha-end" src={ending(dealt.question)} alt={dealt.question.alt} width={900} height={900} unoptimized />
      ) : (
        <ul className="captcha-grid" data-size={size}>
          {Array.from({ length: size }, (_, i) => {
            const tile = dealt?.tiles[i];
            return (
              <li key={`${turn}-${i}`}>
                <button
                  type="button"
                  className="tile"
                  aria-label={tile?.alt ?? "Loading"}
                  aria-pressed={tile ? picked.includes(tile.id) : false}
                  disabled={!tile}
                  onClick={(event) => tile && pick(tile.id, event.timeStamp)}
                >
                  {dealt?.sceneId ? (
                    <span
                      className="tile-art tile-slice"
                      style={{
                        backgroundImage: `url(/images/captcha/${dealt.sceneId}.webp)`,
                        backgroundPosition: `${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%`,
                      }}
                    />
                  ) : (
                    tile && (
                      <span className="tile-art">
                        <Image src={`/images/captcha/${tile.id}.webp`} alt="" width={320} height={320} unoptimized loading="eager" />
                      </span>
                    )
                  )}
                  <Tick />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="captcha-actions">
        <p className="captcha-message" role="status">
          {done && dealt ? dealt.question.result : "There are no wrong answers."}
        </p>
        {done ? (
          <button type="button" className="captcha-next" onClick={another}>
            Another
          </button>
        ) : (
          <button
            type="button"
            className={picked.length ? "captcha-next" : "captcha-next captcha-skip"}
            onClick={(event) => submit(event.timeStamp)}
          >
            {picked.length ? "Done" : "None"}
          </button>
        )}
      </div>
    </section>
  );
}
