"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveProps } from "./shared";

/*
 * The drone comes down wherever the visitor clicked. Looking straight down, losing height is the
 * same as zooming in, so one aerial photo covers the descent and a short clip covers the landing.
 */

interface Spot {
  clip: string;
  /** Middle of the landing spot, as fractions of the aerial photo. */
  middle: [number, number];
  /** How much of the aerial photo the clip starts on. */
  width: number;
  log: string;
  result: string;
}

const pool: Spot = { clip: "pool", middle: [0.22, 0.25], width: 0.4, log: "Surface: flat, reflective", result: "It landed at the deep end." };
const trampoline: Spot = { clip: "trampoline", middle: [0.5, 0.51], width: 0.32, log: "Surface: flat, springy", result: "It landed four times." };
const washing: Spot = { clip: "washing", middle: [0.87, 0.47], width: 0.26, log: "Surface: soft, moving", result: "It landed under a fitted sheet." };
const lunch: Spot = { clip: "lunch", middle: [0.22, 0.86], width: 0.28, log: "Surface: flat, 9 salads", result: "It landed in the potato salad." };
const dog: Spot = { clip: "dog", middle: [0.6, 0.86], width: 0.16, log: "Surface: friendly", result: "It landed, and the dog has it now." };
const barbecue: Spot = { clip: "barbecue", middle: [0.86, 0.9], width: 0.24, log: "Surface: 260 °C", result: "It landed medium rare." };
const roof: Spot = { clip: "roof", middle: [0.81, 0.15], width: 0.3, log: "Surface: 22° slope", result: "It landed on the roof, with the tennis balls." };

/** One spot for each of the sixteen squares. Nowhere on the lawn is out of reach of the dog. */
const SPOTS = [
  pool, pool, dog, roof,
  dog, trampoline, trampoline, washing,
  dog, trampoline, trampoline, washing,
  lunch, lunch, dog, barbecue,
];

const TOP = 25;
const LOW = 5;
const DESCENT = 1.9;
/** Height and time of each bounce on the trampoline. */
const BOUNCES = [[0, 0], [3.4, 0.62], [0, 1.24], [2.1, 1.72], [0, 2.2], [1.1, 2.55], [0, 2.9], [0.4, 3.1], [0, 3.3]];

const ease = (t: number) => t * t * (3 - 2 * t);

function bounceHeight(seconds: number) {
  if (seconds < 0.45) return LOW * (1 - (seconds / 0.45) ** 2);
  const t = seconds - 0.45;
  for (let i = 1; i < BOUNCES.length; i += 2) {
    const [peak, middle] = BOUNCES[i];
    const start = BOUNCES[i - 1][1];
    const end = BOUNCES[i + 1][1];
    if (t < end) return peak * (1 - ((t - middle) / ((end - start) / 2)) ** 2);
  }
  return 0;
}

export default function DroneLanding({ picked, still, onEnd }: LiveProps) {
  // With nothing marked, the drone chooses. It chooses lunch.
  const spot = SPOTS[picked.length ? Number(picked[0]) - 1 : 12];
  const bouncing = spot === trampoline;
  const aerial = useRef<HTMLDivElement>(null);
  const close = useRef<HTMLDivElement>(null);
  const clip = useRef<HTMLVideoElement>(null);
  const height = useRef<HTMLSpanElement>(null);
  const done = useRef(onEnd);
  const [stage, setStage] = useState<"descent" | "landing" | "down">(still ? "down" : "descent");

  useEffect(() => {
    const show = (metres: number) => {
      if (height.current) height.current.textContent = metres.toFixed(1);
    };
    if (still) {
      show(0);
      const video = clip.current;
      if (video) video.currentTime = Math.max(0, (video.duration || 3) - 0.05);
      done.current(spot.result);
      return;
    }

    let request = 0;
    let start = 0;
    let landing = false;
    const finish = () => {
      show(0);
      setStage("down");
      done.current(spot.result);
    };

    const tick = (now: number) => {
      start ||= now;
      const seconds = (now - start) / 1000;
      const t = Math.min(1, seconds / DESCENT);
      const zoom = (1 / spot.width) ** ease(t);
      const reach = 0.5 / zoom;
      const [x, y] = spot.middle.map((at) => Math.min(1 - reach, Math.max(reach, 0.5 + (at - 0.5) * (1 - 1 / zoom) / (1 - spot.width))));
      if (aerial.current) aerial.current.style.transform = `translate(${(0.5 - x * zoom) * 100}%, ${(0.5 - y * zoom) * 100}%) scale(${zoom})`;

      if (t < 1) show(TOP + (LOW - TOP) * ease(t));
      else {
        if (!landing) {
          landing = true;
          setStage("landing");
          clip.current?.play().catch(finish);
        }
        const since = seconds - DESCENT;
        if (bouncing) {
          const metres = bounceHeight(since);
          show(metres);
          if (close.current) {
            // It drifts towards the edge as it bounces.
            const drift = Math.min(1, since / BOUNCES[BOUNCES.length - 1][1]) * 27;
            close.current.style.transform = `rotate(${since * 4}deg) scale(${(1.06 * (LOW + 2)) / (metres + 2)}) translate(${drift}%, ${drift * 0.5}%)`;
          }
          if (since > 3.75) return finish();
        } else {
          const video = clip.current;
          const length = video?.duration || 3;
          show(Math.max(0, LOW * (1 - (video?.currentTime ?? 0) / (length * 0.45))));
          if (video?.ended || since > length + 2) return finish();
        }
      }
      request = requestAnimationFrame(tick);
    };
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [spot, still, bouncing]);

  return (
    <div
      className="feed landing"
      data-stage={stage}
      role="img"
      aria-label={`The view straight down from the drone as it descends on the square you picked. ${spot.result}`}
    >
      <div ref={aerial} className="landing-aerial">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/captcha/drone/rgb.webp" alt="" />
      </div>
      <div ref={close} className="landing-close">
        {bouncing ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/images/captcha/drone/trampoline.webp" alt="" />
        ) : (
          <video ref={clip} src={`/images/captcha/drone/${spot.clip}.mp4`} muted playsInline preload="auto" />
        )}
      </div>
      <span className="landing-target" />
      <p className="feed-tag"><i /> ALT <span ref={height}>25.0</span> m</p>
      <ul className="feed-log">
        <li>Landing spot confirmed by human</li>
        {stage !== "descent" && <li>{spot.log}</li>}
      </ul>
    </div>
  );
}
