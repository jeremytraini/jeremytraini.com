"use client";

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import { rounds, type Answer, type Round } from "@/lib/captcha";
import Tick from "../Tick";
import CatReplay from "./CatReplay";
import { deliver } from "./drone";
import Screen, { preload, type Scene } from "./Screen";
import { clean } from "./vacuum";

const FOLDER = "/images/captcha/";

/** What happens next, for the rounds that end on the device's own camera. */
const scenes: Partial<Record<Round["id"], (picked: string[]) => Scene>> = { paint: clean, parcel: deliver };

/** The same three questions in a different order, never starting with the one they just saw. */
function deal(previous?: Round["id"]) {
  const list = [...rounds];
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  if (list[0].id === previous) list.push(list.shift()!);
  return list;
}

/* The order is random, so it is only decided in the browser. */
let dealt: Round[] | null = null;
const listeners = new Set<() => void>();
const subscribe = (changed: () => void) => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};
const current = () => (dealt ??= deal());
const redeal = (previous?: Round["id"]) => {
  dealt = deal(previous);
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

function Squares({ round, picked, onPick }: { round: Round; picked: string[]; onPick: (id: string, at: number) => void }) {
  return (
    <div className="feed">
      {round.video ? (
        <video className="feed-picture" src={FOLDER + round.video} poster={FOLDER + round.picture} autoPlay loop muted playsInline />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="feed-picture" src={FOLDER + round.picture} alt="" width={960} height={960} />
      )}
      <ul className="captcha-grid">
        {round.squares.map(([id, label]) => (
          <li key={id}>
            <button
              type="button"
              className="tile"
              aria-label={label}
              aria-pressed={picked.includes(id)}
              onClick={(event) => onPick(id, event.timeStamp)}
            >
              <Tick />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface Outcome {
  result: string;
  picture: string;
}

/** The end: all three agents, and how well that went. */
function Report({ order, outcomes }: { order: Round[]; outcomes: Partial<Record<Round["id"], Outcome>> }) {
  return (
    <ul className="feed report">
      {order.map(({ id, agent, picture }) => (
        <li key={id}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={outcomes[id]?.picture ?? FOLDER + picture} alt="" width={96} height={96} />
          <p>
            <strong>{agent}</strong>
            <span>{outcomes[id]?.result ?? "Training skipped."}</span>
            <em><Tick /> Deployed</em>
          </p>
        </li>
      ))}
    </ul>
  );
}

const Retry = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.4M20 4v5.4h-5.4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export default function Captcha() {
  const order = useSyncExternalStore(subscribe, current, () => null);
  const still = useSyncExternalStore(watchMotion, () => window.matchMedia(reducedMotion).matches, () => false);
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [phase, setPhase] = useState<"ask" | "live" | "end">("ask");
  const [outcomes, setOutcomes] = useState<Partial<Record<Round["id"], Outcome>>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);

  const finished = order !== null && turn === order.length;
  const round = order?.[turn] ?? null;
  const id = round?.id;
  const asking = phase === "ask";
  const scene = useMemo(() => (asking || !id ? null : scenes[id]?.(picked) ?? null), [id, picked, asking]);
  const [small, large] = finished
    ? ["Training complete", "My agents are ready"]
    : !round
      ? ["One moment", "Starting the cameras"]
      : phase === "ask" ? round.ask : round.live;

  const pick = (square: string, at: number) => {
    if (!round) return;
    startedAt.current ||= at;
    const next = picked.includes(square) ? picked.filter((other) => other !== square) : round.single ? [square] : [...picked, square];
    setPicked(next);
    // Starts loading what will happen, so it plays the moment they press Verify.
    const ahead = scenes[round.id];
    if (ahead && next.length) preload(ahead(next));
  };

  const submit = (at: number) => {
    if (!round) return;
    save({ question: round.id, shown: round.squares.map(([square]) => square), picked, ms: startedAt.current ? Math.round(at - startedAt.current) : 0 });
    if (round.single && !picked.length) setPicked([String(1 + Math.floor(Math.random() * 16))]);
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
    redeal(finished ? order?.[order.length - 1].id : id);
    setOutcomes({});
    go(0);
  };

  const end = useCallback((result: string, picture?: string) => {
    if (id) setOutcomes((before) => ({ ...before, [id]: { result, picture: picture ?? `${FOLDER}${rounds.find((other) => other.id === id)!.picture}` } }));
    setPhase("end");
  }, [id]);

  const message = finished ? "You’re verified too." : phase === "end" && id ? outcomes[id]?.result : phase === "ask" && round ? `${turn + 1} of ${rounds.length}` : "";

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

      {finished ? (
        <Report order={order} outcomes={outcomes} />
      ) : !round ? (
        <div className="feed" />
      ) : phase === "ask" ? (
        <Squares key={round.id} round={round} picked={picked} onPick={pick} />
      ) : scene ? (
        <Screen key={round.id} scene={scene} still={still} onEnd={end} />
      ) : (
        <CatReplay picked={picked} still={still} onEnd={end} />
      )}

      <div className="captcha-actions">
        <button type="button" className="captcha-retry" onClick={retry} aria-label="Start again" title="Start again">
          <Retry />
        </button>
        <p className="captcha-message" role="status">{message}</p>
        {finished ? null : phase === "ask" ? (
          <button
            type="button"
            className={picked.length ? "captcha-next" : "captcha-next captcha-skip"}
            disabled={!round}
            onClick={(event) => submit(event.timeStamp)}
          >
            {picked.length ? "Verify" : round?.single ? "Anywhere" : "None"}
          </button>
        ) : (
          <button type="button" className={phase === "end" ? "captcha-next" : "captcha-next captcha-skip"} onClick={() => go(turn + 1)}>
            {phase === "live" ? "Skip" : turn === rounds.length - 1 ? "Finish" : "Next"}
          </button>
        )}
      </div>
    </section>
  );
}
