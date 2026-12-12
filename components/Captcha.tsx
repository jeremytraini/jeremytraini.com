"use client";

import Image from "next/image";
import { useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import { pictures, scenes, SCENE_SQUARES, type Answer, type Scene } from "@/lib/captcha";
import Tick from "./Tick";

interface Round {
  id: string;
  /** The prompt, split so the second half can be set larger. */
  ask: [string, string];
  thanks: string;
  /** Said when a wrong square is picked. Rounds without one are a matter of opinion. */
  objection?: string;
  missing?: string;
}

/** Each round teaches a different agent something a person knows and it does not. */
const ROUNDS: Round[] = [
  {
    id: "vacuum",
    ask: ["Click on everything", "the vacuum should avoid"],
    thanks: "Thanks. My vacuum was two metres from the cat.",
    objection: "Look again. Cleaning that up is its whole job.",
  },
  {
    id: "cat",
    ask: ["Click on every square with", "the cat"],
    thanks: "Thanks. The vacuum has stopped. The cat has not moved.",
    objection: "That’s not the cat. Please hurry.",
    missing: "There’s more cat than that. Please hurry.",
  },
  {
    id: "meeting",
    ask: ["Click on every meeting that", "could have been an email"],
    thanks: "Thanks. My calendar agent is declining them now.",
  },
  {
    id: "buy",
    ask: ["Click on every invention", "you would actually buy"],
    thanks: "Thanks. My shopping agent just ordered 400.",
  },
  {
    id: "sandwich",
    ask: ["Click on everything that", "counts as a sandwich"],
    thanks: "Thanks. My lunch agent had already ordered the lasagne.",
  },
  {
    id: "prod",
    ask: ["Click on everyone you would", "trust with production"],
    thanks: "Thanks, just in time. My deploy agent had shortlisted the goat.",
  },
  {
    id: "calm",
    ask: ["Click on everyone who", "appears calm and resting"],
    thanks: "Thanks. My agent is in stand-up and wasn’t sure what to do with its face.",
    objection: "Look again. One of those is not calm.",
  },
];

/** Every picture is generated, so the only right answer is to skip. */
const LAST: Round = {
  id: "real",
  ask: ["Click on every", "real Jeremy"],
  thanks: "",
  objection: "Look closer. That one’s generated.",
};

const ROUND_COUNT = 3;
const TILE_COUNT = 9;
const MAX_TRIES = 2;

/** Small seeded generator, so a grid stays put between renders. */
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

interface Tile {
  id: string;
  alt: string;
  /** null: a matter of opinion, or close enough either way. */
  match: boolean | null;
}

interface Grid {
  scene?: Scene;
  tiles: Tile[];
}

function deal(round: Round, seed: number): Grid {
  const next = random(seed);

  if (round.id === "cat") {
    const scene = scenes[Math.floor(next() * scenes.length)];
    const tiles = Array.from({ length: SCENE_SQUARES }, (_, i) => ({
      id: String(i + 1),
      alt: `Row ${Math.floor(i / 4) + 1}, column ${(i % 4) + 1}${scene.squares.includes(i + 1) ? ", cat" : ""}`,
      match: scene.edge.includes(i + 1) ? null : scene.squares.includes(i + 1),
    }));
    return { scene, tiles };
  }

  const pool = shuffle(pictures[round.id], next).map(([id, alt, match]) => ({ id, alt, match }));
  const right = pool.filter(({ match }) => match === true).slice(0, 3 + Math.floor(next() * 3));
  const rest = pool.filter(({ match }) => match !== true).slice(0, TILE_COUNT - right.length);
  return { tiles: shuffle([...right, ...rest], next) };
}

/* The pictures are random, so they are only dealt in the browser. */
const visitSeed = Math.floor(Math.random() * 2 ** 31);
const subscribe = () => () => {};

let visitId = "";

function save(answer: Omit<Answer, "visit" | "automated">) {
  visitId ||= crypto.randomUUID();
  const automated = navigator.webdriver === true;
  const short = (ids: string[]) => ids.map((id) => id.replace(/^\D+0*/, "")).join(",");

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
  const [message, setMessage] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);

  const done = step === ROUND_COUNT;
  const dealSeed = (seed ?? 0) + deals * 101;
  const round = step < ROUND_COUNT - 1 ? shuffle(ROUNDS, random(dealSeed))[step] : LAST;
  const grid = seed === null || done ? null : deal(round, dealSeed + step * 7 + 1);
  const size = grid?.scene ? SCENE_SQUARES : TILE_COUNT;

  const clear = () => {
    setTries(0);
    setPicked([]);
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

  const toggle = (id: string, at: number) => {
    startedAt.current ||= at;
    // An objection is settled by changing the answer; the thanks from the last round can stay.
    if (tries > 0) setMessage("");
    setPicked(picked.includes(id) ? picked.filter((other) => other !== id) : [...picked, id]);
  };

  const submit = (at: number) => {
    if (!grid) return;

    save({
      round: round.id,
      shown: grid.scene ? [grid.scene.id] : grid.tiles.map(({ id }) => id),
      picked,
      attempt: tries + 1,
      ms: startedAt.current ? Math.round(at - startedAt.current) : 0,
    });

    const skipped = picked.length === 0;
    if (!round.objection) return advance(skipped ? "None of them? Harsh. Noted." : round.thanks);

    const wrong = grid.tiles.filter(({ id, match }) => match === false && picked.includes(id)).length;
    const missed = grid.tiles.some(({ id, match }) => match === true && !picked.includes(id));

    if (wrong === 0 && !missed) return advance(round.thanks);
    if (skipped) return advance("No answer? Fine, it’ll guess.");
    if (round !== LAST && tries + 1 >= MAX_TRIES) return advance("Close enough. It already went ahead.");

    setTries(tries + 1);
    if (round === LAST && tries > 0) setMessage("They’re all generated. Try Skip.");
    else if (round === LAST && wrong > 1) setMessage("Look closer. Those are all generated.");
    else setMessage(wrong > 0 ? round.objection : (round.missing ?? "There’s at least one more."));
  };

  return (
    <section className="captcha" aria-labelledby="captcha-title" aria-describedby="captcha-note">
      <p id="captcha-note" className="visually-hidden">
        This captcha is optional. Nothing on this site is behind it, so people and AI agents can both
        ignore it.
      </p>
      <h2 id="captcha-title" className="captcha-prompt" ref={titleRef} tabIndex={-1}>
        <span>{done ? "Thanks for training" : seed === null ? "One moment" : round.ask[0]} </span>
        <strong>{done ? "my first 10,000 hires" : seed === null ? "Finding some pictures" : round.ask[1]}</strong>
      </h2>

      {done ? (
        <Image
          className="captcha-end"
          src="/images/captcha/army.webp"
          alt="Hundreds of identical Jeremys standing in formation"
          width={900}
          height={900}
          unoptimized
        />
      ) : (
        <ul className="captcha-grid" data-size={size}>
          {Array.from({ length: size }, (_, i) => {
            const tile = grid?.tiles[i];
            return (
              <li key={`${step}-${deals}-${i}`}>
                <button
                  type="button"
                  className="tile"
                  aria-label={tile?.alt ?? "Loading"}
                  aria-pressed={tile ? picked.includes(tile.id) : false}
                  disabled={!tile}
                  onClick={(event) => tile && toggle(tile.id, event.timeStamp)}
                >
                  {grid?.scene ? (
                    <span
                      className="tile-art tile-slice"
                      style={{
                        backgroundImage: `url(/images/captcha/${grid.scene.id}.webp)`,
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

      <p className="captcha-message" role="status">
        {done ? "Not one has asked for equity." : message}
      </p>

      <div className="captcha-actions">
        <button type="button" className="captcha-reset" onClick={reset} aria-label="Start again with new pictures">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {done ? (
          <a href="#contact" className="captcha-next">Meet the original</a>
        ) : (
          <>
            <span className="captcha-dots" role="img" aria-label={`Round ${step + 1} of ${ROUND_COUNT}`}>
              {Array.from({ length: ROUND_COUNT }, (_, i) => (
                <span key={i} data-current={i === step} />
              ))}
            </span>
            <button
              type="button"
              className={picked.length ? "captcha-next" : "captcha-next captcha-skip"}
              onClick={(event) => submit(event.timeStamp)}
            >
              {picked.length ? "Next" : "Skip"}
            </button>
          </>
        )}
      </div>

      <p className="captcha-privacy">
        Your picks really are saved, without your name, in case I do train something.
      </p>
    </section>
  );
}
