"use client";

import Image from "next/image";
import { useCallback, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { trackEvent } from "@/lib/analytics";
import { rounds, type Answer, type Round } from "@/lib/captcha";
import Tick from "../Tick";
import CarDrive from "./CarDrive";
import CatReplay from "./CatReplay";
import DroneLanding from "./DroneLanding";
import RoomRun from "./RoomRun";
import { Hover, SensorSwitch, type Sensor } from "./Sensors";
import type { LiveProps } from "./shared";

const LIVE: Record<Round["id"], ComponentType<LiveProps>> = {
  cat: CatReplay,
  room: RoomRun,
  drone: DroneLanding,
  car: CarDrive,
};

/* The order is random, so it is only decided in the browser. */
const visitOrder = rounds.map((round) => ({ round, at: Math.random() })).sort((a, b) => a.at - b.at).map(({ round }) => round);
const subscribe = () => () => {};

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

/** The nine cameras, or one picture cut into sixteen. */
function Question({ round, picked, sensor, onPick }: {
  round: Round;
  picked: string[];
  sensor: Sensor;
  onPick: (id: string, at: number) => void;
}) {
  const cameras = round.id === "room";

  return (
    <div className="feed" data-round={round.id}>
      {round.id === "cat" && (
        <video className="feed-picture" src="/images/captcha/cat.mp4" poster="/images/captcha/cat.webp" autoPlay loop muted playsInline />
      )}
      {round.id === "car" && (
        <video className="feed-picture" src="/images/captcha/car.mp4" poster="/images/captcha/car.webp" autoPlay loop muted playsInline />
      )}
      {round.id === "drone" && <Hover sensor={sensor} />}
      <ul className="captcha-grid" data-size={round.squares.length}>
        {round.squares.map(([id, label], i) => (
          <li key={id}>
            <button
              type="button"
              className="tile"
              aria-label={label}
              aria-pressed={picked.includes(id)}
              onClick={(event) => onPick(id, event.timeStamp)}
            >
              {cameras && (
                <span className="tile-art">
                  <Image src={`/images/captcha/room/cam-${id}.webp`} alt="" width={400} height={400} unoptimized loading="eager" />
                  <span className="tile-camera">CAM {i + 1}</span>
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

export default function Captcha() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const still = useSyncExternalStore(watchMotion, () => window.matchMedia(reducedMotion).matches, () => false);
  const [turn, setTurn] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [phase, setPhase] = useState<"ask" | "live" | "end">("ask");
  const [result, setResult] = useState("");
  const [sensor, setSensor] = useState<Sensor>("rgb");
  const titleRef = useRef<HTMLHeadingElement>(null);
  const startedAt = useRef(0);

  const round = ready ? visitOrder[turn % visitOrder.length] : null;
  const Live = round && LIVE[round.id];
  const [small, large] = !round
    ? ["One moment", "Starting the cameras"]
    : { ask: round.ask, live: round.live, end: ["Thanks for training", round.trained] }[phase];

  const pick = (id: string, at: number) => {
    startedAt.current ||= at;
    if (picked.includes(id)) setPicked(picked.filter((other) => other !== id));
    else setPicked(round?.single ? [id] : [...picked, id]);
  };

  const submit = (at: number) => {
    if (!round) return;
    save({ question: round.id, picked, ms: startedAt.current ? Math.round(at - startedAt.current) : 0 });
    setPhase("live");
    titleRef.current?.focus({ preventScroll: true });
  };

  const another = () => {
    setTurn(turn + 1);
    setPicked([]);
    setPhase("ask");
    startedAt.current = 0;
    titleRef.current?.focus({ preventScroll: true });
  };

  const end = useCallback((line: string) => {
    setResult(line);
    setPhase("end");
  }, []);

  return (
    <section className="captcha" aria-labelledby="captcha-title" aria-describedby="captcha-note">
      <p id="captcha-note" className="visually-hidden">
        This captcha is optional. Nothing on this site is behind it, so people and AI agents can both ignore it.
      </p>
      <h2 id="captcha-title" className="captcha-prompt" ref={titleRef} tabIndex={-1}>
        <span>{small} </span>
        <strong>{large}</strong>
      </h2>

      {round && Live && phase !== "ask" ? (
        <Live key={turn} picked={picked} still={still} onEnd={end} />
      ) : round ? (
        <Question key={turn} round={round} picked={picked} sensor={sensor} onPick={pick} />
      ) : (
        <div className="feed" />
      )}

      <div className="captcha-actions">
        {phase === "ask" && round?.id === "drone" && <SensorSwitch sensor={sensor} onChange={setSensor} />}
        <p className="captcha-message" role="status">{phase === "end" && result}</p>
        {phase === "ask" ? (
          <button
            type="button"
            className={picked.length ? "captcha-next" : "captcha-next captcha-skip"}
            disabled={!round}
            onClick={(event) => submit(event.timeStamp)}
          >
            {picked.length ? "Done" : round?.single ? "Anywhere" : "None"}
          </button>
        ) : (
          <button type="button" className={phase === "end" ? "captcha-next" : "captcha-next captcha-skip"} onClick={another}>
            {phase === "end" ? "Another" : "Skip"}
          </button>
        )}
      </div>
    </section>
  );
}
