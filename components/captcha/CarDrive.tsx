"use client";

import { useEffect, useRef, useState } from "react";
import type { LiveProps } from "./shared";

/*
 * The truck ahead is carrying traffic lights. If those were marked, the car stops for them, they
 * drive off, it catches up, and it stops again. The boxes are a real detector’s real output.
 */

const LIGHTS = ["6", "7", "10", "11"];

/** What else the car now has to stop for. The bottom row is its own bonnet. */
const ALSO: Record<string, string> = {
  1: "trees", 2: "sky", 3: "sky", 4: "trees", 5: "trees", 8: "trees", 9: "road", 12: "road",
  13: "itself", 14: "itself", 15: "itself", 16: "itself",
};

/** The result shows as it pulls up behind the truck for the second time. The clip then carries on for a while. */
const PAYOFF = 1.12;
const LAST_STOP = 9;

/** The clip is one loop: right behind the truck, losing it, then catching up with it again. */
function readout(t: number) {
  if (t < 0.2) return { speed: 100 - 72 * (t / 0.2), state: "Braking for 15 red lights" };
  if (t < 0.36) return { speed: 28, state: "Red lights are leaving" };
  if (t < 0.78) return { speed: 28 + 84 * ((t - 0.36) / 0.42), state: "Road clear" };
  return { speed: 112 - 12 * ((t - 0.78) / 0.22), state: "15 red lights ahead" };
}

export default function CarDrive({ picked, still, onEnd }: LiveProps) {
  const stopping = picked.some((id) => LIGHTS.includes(id));
  const also = [...new Set(picked.map((id) => ALSO[id]).filter(Boolean))];
  const video = useRef<HTMLVideoElement>(null);
  const speed = useRef<HTMLSpanElement>(null);
  const done = useRef(onEnd);
  const [stops, setStops] = useState(stopping ? 1 : 0);
  const [state, setState] = useState(stopping ? "Braking for 15 red lights" : "Following truck");

  useEffect(() => {
    const result = stopping ? "It keeps stopping for the same truck." : "It followed the truck all the way to the traffic light depot.";
    const player = video.current;
    if (still || !player) {
      done.current(result);
      return;
    }
    let request = 0;
    let loops = 0;
    let before = 0;
    let finished = false;
    const finish = () => {
      if (!finished) done.current(result);
      finished = true;
    };
    const tick = () => {
      const t = player.currentTime / (player.duration || 5);
      if (t < before - 0.5) {
        loops += 1;
        if (stopping) setStops(loops + 1);
      }
      before = t;
      if (loops + t >= (stopping ? PAYOFF : 0.9)) finish();
      if (loops + 1 >= LAST_STOP) return player.pause();

      const now = stopping ? readout(t) : { speed: 98 + Math.sin(t * 2 * Math.PI * 3) * 1.4, state: "Following truck" };
      if (speed.current) speed.current.textContent = String(Math.round(now.speed));
      setState(now.state);
      request = requestAnimationFrame(tick);
    };
    player.play().catch(finish);
    request = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(request);
  }, [still, stopping]);

  return (
    <div
      className="feed drive"
      role="img"
      aria-label={
        stopping
          ? "Dashcam footage with detection boxes. The car brakes for the traffic lights on the truck, the truck drives away, the car catches up and brakes again."
          : "Dashcam footage with detection boxes. The car follows a truck full of traffic lights down the motorway."
      }
    >
      <video ref={video} className="feed-picture" src={`/images/captcha/car-${stopping ? "stop" : "follow"}.mp4`} poster="/images/captcha/car.webp" muted loop playsInline preload="auto" />
      <p className="feed-tag"><i /> FRONT MAIN</p>
      <p className="drive-speed"><span ref={speed}>100</span> km/h</p>
      <ul className="feed-log">
        {also.length > 0 && <li>Also stopping for: {also.join(", ")}</li>}
        {stopping && <li>Stops: {stops}</li>}
        <li>{state}</li>
      </ul>
    </div>
  );
}
