"use client";

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import { rounds, type Answer, type Round, type Situation } from "@/lib/captcha";
import Tick from "../Tick";
import CatReplay from "./CatReplay";
import Footage, { preload } from "./Footage";
import { tell } from "./stories";

/** How many questions each situation asks before it's over. */
const LENGTH = 3;
const LAST = "jt_captcha_last";

interface Question {
  round: Round;
  squares: [string, string][];
}

function shuffle<T>(items: readonly T[]) {
  const list = [...items];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

function ask(round: Round): Question {
  if (round.fixed) return { round, squares: round.squares };
  const always = round.always ?? [];
  const rest = shuffle(round.squares.map(([id]) => id).filter((id) => !always.includes(id)));
  const shown = [...always, ...rest.slice(0, 9 - always.length)];
  return { round, squares: round.squares.filter(([id]) => shown.includes(id)) };
}

/** Three questions about one situation, and never the situation they had last time. */
function deal(previous?: Situation): Question[] {
  let last = previous;
  try {
    last ??= (localStorage.getItem(LAST) ?? undefined) as Situation | undefined;
  } catch {}
  const [situation] = shuffle([...new Set(rounds.map((round) => round.situation))].filter((name) => name !== last));
  try {
    localStorage.setItem(LAST, situation);
  } catch {}
  return shuffle(rounds.filter((round) => round.situation === situation)).slice(0, LENGTH).map(ask);
}

/* It's all random, so it is only decided in the browser. */
let dealt: Question[] | null = null;
const listeners = new Set<() => void>();
const subscribe = (changed: () => void) => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};
const current = () => (dealt ??= deal());
const redeal = () => {
  dealt = deal(dealt?.[0].round.situation);
  listeners.forEach((changed) => changed());
};

const reducedMotion = "(prefers-reduced-motion: reduce)";
const watchMotion = (changed: () => void) => {
  const query = window.matchMedia(reducedMotion);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

let visitId = "";

function save(answer: Omit<Answer, "visit" | "automated">) {
  visitId ||= crypto.randomUUID();
  const automated = navigator.webdriver === true;
  trackEvent("captcha_answer", { question: answer.question, picked: answer.picked.join(",") || "none", automated });
  fetch("/api/captcha", {
    method: "POST",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visit: visitId, automated, ...answer }),
  }).catch(() => {});
}

function Squares({ question: { round, squares }, picked, onPick }: {
  question: Question;
  picked: string[];
  onPick: (id: string, at: number) => void;
}) {
  const whole = round.id === "hair";

  return (
    <div className="feed">
      {whole && <video className="feed-picture" src="/images/captcha/hair/cat.mp4" poster="/images/captcha/hair/cat.webp" autoPlay loop muted playsInline />}
      <ul className="captcha-grid" data-size={squares.length}>
        {squares.map(([id, label]) => (
          <li key={id}>
            <button
              type="button"
              className="tile"
              aria-label={label}
              aria-pressed={picked.includes(id)}
              onClick={(event) => onPick(id, event.timeStamp)}
            >
              {!whole && (
                <span className="tile-art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/captcha/${round.id}/tile-${id}.webp`} alt="" width={240} height={240} />
                </span>
              )}
              <Tick />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

const Retry = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.4M20 4v5.4h-5.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function Captcha() {
  const questions = useSyncExternalStore(subscribe, current, () => null);
  const still = useSyncExternalStore(watchMotion, () => window.matchMedia(reducedMotion).matches, () => false);
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [phase, setPhase] = useState<"ask" | "live" | "end">("ask");
  const [result, setResult] = useState("");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);

  const question = questions?.[turn] ?? null;
  const round = question?.round ?? null;
  const story = useMemo(
    () => (question && question.round.id !== "hair" && (picked.length || !question.round.single) ? tell(question.round.id, picked, question.squares.map(([id]) => id)) : null),
    [question, picked]
  );
  const [small, large] = !round
    ? ["One moment", "Starting the cameras"]
    : { ask: round.ask, live: round.live, end: ["Thanks for training", round.trained] }[phase];

  const pick = (id: string, at: number) => {
    if (!question) return;
    startedAt.current ||= at;
    const next = picked.includes(id) ? picked.filter((other) => other !== id) : question.round.single ? [id] : [...picked, id];
    setPicked(next);
    // Starts loading what will happen, so it plays the moment they press Verify.
    if (question.round.id !== "hair" && next.length) preload(tell(question.round.id, next, question.squares.map(([name]) => name)));
  };

  const submit = (at: number) => {
    if (!question) return;
    const shown = question.squares.map(([id]) => id);
    const choice = question.round.single && !picked.length ? [shown[Math.floor(Math.random() * shown.length)]] : picked;
    save({ question: question.round.id, shown, picked, ms: startedAt.current ? Math.round(at - startedAt.current) : 0 });
    setPicked(choice);
    setPhase("live");
    titleRef.current?.focus({ preventScroll: true });
  };

  const go = (to: number) => {
    setTurn(to);
    setPicked([]);
    setPhase("ask");
    startedAt.current = 0;
    titleRef.current?.focus({ preventScroll: true });
  };
  const retry = () => {
    redeal();
    go(0);
  };

  const end = useCallback((line: string) => {
    setResult(line);
    setPhase("end");
  }, []);

  const over = turn === LENGTH - 1;

  return (
    <section className="captcha" aria-labelledby="captcha-title" aria-describedby="captcha-note">
      <p id="captcha-note" className="visually-hidden">
        This captcha is optional. Nothing on this site is behind it, so people and AI agents can both ignore it.
      </p>
      <div className="captcha-prompt">
        <h2 id="captcha-title" ref={titleRef} tabIndex={-1}>
          <span>{small} </span>
          <strong>{large}</strong>
        </h2>
        {phase === "ask" && round && <p>{round.why}</p>}
      </div>

      {!question || !round ? (
        <div className="feed" />
      ) : phase === "ask" ? (
        <Squares key={round.id + turn} question={question} picked={picked} onPick={pick} />
      ) : round.id === "hair" ? (
        <CatReplay picked={picked} still={still} onEnd={end} />
      ) : (
        story && <Footage story={story} still={still} onEnd={end} />
      )}

      <div className="captcha-actions">
        <button type="button" className="captcha-retry" onClick={retry} aria-label="Try a different captcha" title="Try a different one">
          <Retry />
        </button>
        <p className="captcha-message" role="status">{phase === "end" ? result : phase === "ask" && round ? `${turn + 1} of ${LENGTH}` : ""}</p>
        {phase === "ask" ? (
          <button
            type="button"
            className={picked.length ? "captcha-next" : "captcha-next captcha-skip"}
            disabled={!round}
            onClick={(event) => submit(event.timeStamp)}
          >
            {picked.length ? "Verify" : round?.single ? "Anywhere" : "None"}
          </button>
        ) : (
          <button type="button" className={phase === "end" ? "captcha-next" : "captcha-next captcha-skip"} onClick={() => (over ? retry() : go(turn + 1))}>
            {phase === "live" ? "Skip" : over ? "Again" : "Next"}
          </button>
        )}
      </div>
    </section>
  );
}
