"use client";

import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { trackEvent } from "@/lib/analytics";
import { rounds, type Answer, type Outcome, type Round } from "@/lib/captcha";
import Tick from "../Tick";
import CatReplay from "./CatReplay";
import { arrest } from "./intruder";
import Teach, { canTeach, preloadTeach, type Taught } from "./robot/Teach";
import Screen, { preload, type Scene } from "./Screen";
import { relocate } from "./shark";

const FOLDER = "/images/captcha/";

/** What happens next, for the rounds that end on the device's own camera. */
const scenes: Partial<Record<Round["id"], (picked: string[]) => Scene>> = { intruder: arrest, shark: relocate };

const byId = (id: Round["id"]) => rounds.find((round) => round.id === id)!;

/** The cat, one of the other cameras and then the robot. A second go gets the camera they missed. */
function deal(before?: Round[]) {
  const cameras = [byId("intruder"), byId("shark")];
  const seen = before ? cameras.findIndex((camera) => before.includes(camera)) : Math.floor(Math.random() * 2);
  const [next, spare] = [cameras[1 - seen], cameras[seen]];
  const list = [byId("hair"), next];
  if (Math.random() < 0.5) list.reverse();
  return [...list, canTeach() ? byId("egg") : spare];
}

/* The order is random, so it is only decided in the browser. */
let dealt: Round[] | null = null;
const listeners = new Set<() => void>();
const subscribe = (changed: () => void) => {
  listeners.add(changed);
  return () => listeners.delete(changed);
};
const current = () => (dealt ??= deal());
const change = (next: Round[]) => {
  dealt = next;
  listeners.forEach((changed) => changed());
};
/** Swaps the robot for the camera that was left out, if it turns out the robot can’t be drawn. */
const replaceRobot = () => {
  const now = current();
  change(now.map((round) => (round.id === "egg" ? rounds.find((other) => !now.includes(other))! : round)));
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

interface Ending {
  result: string;
  picture: string;
}

/** The end: all three agents, and how well that went. */
function Report({ order, outcomes }: { order: Round[]; outcomes: Partial<Record<Round["id"], Ending>> }) {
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
  const [outcomes, setOutcomes] = useState<Partial<Record<Round["id"], Ending>>>({});
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);
  const robot = useRef<Taught>(null);
  const [holding, setHolding] = useState(false);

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
    const next = picked.includes(square) ? picked.filter((other) => other !== square) : [...picked, square];
    setPicked(next);
    // Starts loading what will happen, so it plays the moment they press Verify.
    const ahead = scenes[round.id];
    if (ahead && next.length) preload(ahead(next));
  };

  const submit = (at: number) => {
    if (!round) return;
    if (id === "egg" && holding) return robot.current?.letGo();
    save({ question: round.id, shown: round.squares.map(([square]) => square), picked, ms: startedAt.current ? Math.round(at - startedAt.current) : 0 });
    if (id === "egg") return go(turn + 1);
    setPhase("live");
    titleRef.current?.focus({ preventScroll: true });
  };

  const taught = (outcome: Outcome, path: number[], ms: number) => {
    save({ question: "egg", shown: byId("egg").squares.map(([square]) => square), picked: [outcome], ms, path });
    setPhase("live");
    titleRef.current?.focus({ preventScroll: true });
  };

  const go = (to: number) => {
    setTurn(to);
    setPicked([]);
    setPhase("ask");
    setHolding(false);
    if (to > 0 && order?.[2].id === "egg") preloadTeach();
    startedAt.current = 0;
    titleRef.current?.focus({ preventScroll: true });
  };
  const retry = () => {
    change(deal(current()));
    setOutcomes({});
    go(0);
  };

  const end = useCallback((result: string, picture?: string) => {
    if (id) setOutcomes((before) => ({ ...before, [id]: { result, picture: picture ?? FOLDER + byId(id).picture } }));
    setPhase("end");
  }, [id]);

  const message = finished ? "You’re verified too." : phase === "end" && id ? outcomes[id]?.result : phase === "ask" && round ? `${turn + 1} of ${order!.length}` : "";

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
      ) : round.id === "egg" ? (
        <Teach
          ref={robot}
          poster={FOLDER + round.picture}
          still={still}
          onHold={setHolding}
          onTaught={taught}
          onEnd={end}
          onFail={replaceRobot}
        />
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
            className={picked.length || holding ? "captcha-next" : "captcha-next captcha-skip"}
            disabled={!round}
            onClick={(event) => submit(event.timeStamp)}
          >
            {id === "egg" ? (holding ? "Let go" : "Skip") : picked.length ? "Verify" : "None"}
          </button>
        ) : (
          <button type="button" className={phase === "end" ? "captcha-next" : "captcha-next captcha-skip"} onClick={() => go(turn + 1)}>
            {phase === "live" ? "Skip" : turn === order!.length - 1 ? "Finish" : "Next"}
          </button>
        )}
      </div>
    </section>
  );
}
