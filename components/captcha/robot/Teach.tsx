"use client";

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import type { Outcome } from "@/lib/captcha";
import { clock, detect, stamp } from "../overlay";
import { makeNoise, Notice, QUALITY, SIZE } from "../Screen";
import type { Lesson, Sample } from "./lesson";

/*
 * The visitor moves the egg and the arm follows. When they let go, the same recording drives every
 * robot in the building while the camera backs away.
 */

const ROBOT = 878_789_573;
const ROBOTS = 2_147_483_647;
const count = (n: number) => n.toLocaleString("en");
const results: Record<Outcome, string> = {
  cup: `Put ${count(ROBOTS)} eggs in cups.`,
  broken: `Broke ${count(ROBOTS)} eggs.`,
  beside: `Missed ${count(ROBOTS)} cups.`,
};

/** Seconds from the egg landing to the camera moving, for the camera to move, and to the message. */
const HOLD = 0.5;
const AWAY = 5.6;
const NOTICE = 4.6;
/** Nothing needs to keep moving forever. */
const REST = 25;
const FRAME = 1000 / 30;
const PATIENCE = 12_000;
/** Metres per second, and metres for each press of an arrow key. */
const FASTEST = 1.1;
const STEP = 0.02;

const modules = () => Promise.all([import("./world"), import("./arm"), import("./lesson")]);

/** Starts downloading the robot before it is needed. */
export function preloadTeach() {
  modules().catch(() => {});
  fetch("/images/captcha/robot/arm.bin").catch(() => {});
}

let able: boolean | undefined;
/** Whether this device can draw the robots at a reasonable speed. */
export function canTeach() {
  if (able === undefined) {
    const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    able = context !== null;
  }
  return able;
}

export interface Taught {
  letGo: () => void;
}

interface Props {
  ref: Ref<Taught>;
  poster: string;
  still: boolean;
  onHold: (holding: boolean) => void;
  onTaught: (outcome: Outcome, path: number[], ms: number) => void;
  onEnd: (result: string, picture?: string) => void;
  onFail: () => void;
}

/** A dotted line from the egg to the cup, until they get the idea. */
function hint(context: CanvasRenderingContext2D, from: { x: number; y: number }, to: { x: number; y: number }, seconds: number) {
  const [x0, y0, x1, y1] = [from.x, from.y, to.x, to.y].map((n) => n * SIZE);
  const [cx, cy] = [(x0 + x1) / 2, Math.min(y0, y1) - SIZE * 0.1];
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  const line = (width: number, colour: string) => {
    context.strokeStyle = colour;
    context.lineWidth = width;
    context.setLineDash([1, 13]);
    context.lineDashOffset = -seconds * 22;
    context.beginPath();
    context.moveTo(x0, y0);
    context.quadraticCurveTo(cx, cy, x1, y1);
    context.stroke();
    context.setLineDash([]);
    context.beginPath();
    const angle = Math.atan2(y1 - cy, x1 - cx);
    for (const side of [-0.55, 0.55]) {
      context.moveTo(x1, y1);
      context.lineTo(x1 - Math.cos(angle + side) * 19, y1 - Math.sin(angle + side) * 19);
    }
    context.stroke();
  };
  line(8, "rgb(0 0 0 / .4)");
  line(5, "#fff");
  context.restore();
}

export default function Teach({ ref, poster, still, onHold, onTaught, onEnd, onFail }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const grip = useRef<HTMLButtonElement>(null);
  const letGo = useRef(() => {});
  const props = useRef({ still, onHold, onTaught, onEnd, onFail });
  const [state, setState] = useState<"loading" | "ready" | "taught" | "noticed">("loading");

  useEffect(() => {
    props.current = { still, onHold, onTaught, onEnd, onFail };
  });
  useImperativeHandle(ref, () => ({ letGo: () => letGo.current() }), []);

  useEffect(() => {
    const screen = canvas.current?.getContext("2d");
    const handle = grip.current;
    if (!screen || !handle) return;
    const abort = new AbortController();
    const { signal } = abort;
    let world: import("./world").World | undefined;
    let lesson: Lesson | undefined;
    let finished = false;

    // Whatever goes wrong, the visitor gets another question or the ending.
    const fail = () => {
      if (signal.aborted || finished) return;
      finished = true;
      abort.abort();
      if (lesson) props.current.onEnd(results[lesson.outcome]);
      else props.current.onFail();
    };
    const timeout = setTimeout(fail, PATIENCE);

    const start = async () => {
      const [{ build }, { reach, REST: rest }, { allowed, at, shorten, teach, CUP, GRIPPED, PLANE, START }] = await modules();
      const film = document.createElement("canvas");
      film.addEventListener("webglcontextlost", fail, { signal });
      const built = await build(film, SIZE, ROBOT, signal);
      if (signal.aborted) return built.dispose();
      world = built;
      clearTimeout(timeout);

      const sensor = document.createElement("canvas");
      sensor.width = sensor.height = SIZE;
      const context = sensor.getContext("2d")!;
      const noise = makeNoise();
      const corners = context.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.36, SIZE / 2, SIZE / 2, SIZE * 0.74);
      corners.addColorStop(0, "rgb(8 10 14 / 0)");
      corners.addColorStop(1, "rgb(8 10 14 / .34)");
      const [hours, minutes] = [9 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60)];

      const egg = { ...START };
      const target = { ...START };
      const angles = [...rest];
      reach(angles, PLANE, egg.y, egg.z, 80);
      const recording: Sample[] = [{ t: 0, ...egg, angles: [...angles] }];
      let recorded = 0;
      let holding = false;
      let startedAt = 0;
      let taughtAt = 0;
      let noticed = false;

      const aim = (y: number, z: number) => {
        if (lesson) return;
        startedAt ||= performance.now();
        Object.assign(target, allowed(y, z));
        if (holding || Math.hypot(target.y - START.y, target.z - START.z) < 0.012) return;
        holding = true;
        props.current.onHold(true);
      };
      letGo.current = () => {
        if (lesson || recording.length < 2) return;
        lesson = teach(recording);
        taughtAt = performance.now();
        setState("taught");
        props.current.onTaught(lesson.outcome, shorten(lesson), Math.round(taughtAt - startedAt));
      };

      let drag: { x: number; y: number; from: { y: number; z: number } } | null = null;
      handle.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) return;
        drag = { x: event.clientX, y: event.clientY, from: { ...egg } };
        handle.setPointerCapture(event.pointerId);
      }, { signal });
      handle.addEventListener("pointermove", (event) => {
        if (!drag) return;
        const metres = built.across / screen.canvas.clientWidth;
        aim(drag.from.y + (event.clientX - drag.x) * metres, drag.from.z - (event.clientY - drag.y) * metres);
      }, { signal });
      handle.addEventListener("pointerup", () => {
        drag = null;
        if (holding) letGo.current();
      }, { signal });
      handle.addEventListener("pointercancel", () => { drag = null; }, { signal });
      handle.addEventListener("keydown", (event) => {
        const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[event.key];
        if (move) {
          event.preventDefault();
          aim(target.y + move[0] * STEP, target.z + move[1] * STEP);
        } else if ((event.key === "Enter" || event.key === " ") && holding) {
          event.preventDefault();
          letGo.current();
        }
      }, { signal });

      const begun = performance.now();
      let last = begun;
      let shown = "";

      const follow = (passed: number) => {
        const [dy, dz] = [target.y - egg.y, target.z - egg.z];
        const far = Math.hypot(dy, dz);
        if (far < 0.0004) return;
        // The arm eases towards the pointer, no faster than a careful robot would.
        const step = Math.min(1, (FASTEST * passed) / far, 1 - Math.exp(-passed * 16));
        Object.assign(egg, allowed(egg.y + dy * step, egg.z + dz * step));
        reach(angles, PLANE, egg.y, egg.z, 4);
        // Time only counts while it moves, so stopping to think isn't part of the lesson.
        recorded += passed;
        recording.push({ t: recorded, ...egg, angles: [...angles] });
      };

      const record = (now: number) => {
        const passed = Math.min(0.1, (now - last) / 1000);
        last = now;
        let away = 0;
        let over = false;
        if (!lesson) {
          follow(passed);
          const position = egg.y.toFixed(4) + egg.z.toFixed(4);
          if (position !== shown) built.draw({ angles, open: GRIPPED, egg: { ...egg, tilt: 0, whole: true }, splat: 0 }, 0);
          shown = position;
          const { x, y } = built.place(egg.y, egg.z);
          handle.style.left = `${x * 100}%`;
          handle.style.top = `${y * 100}%`;
        } else {
          const since = (now - taughtAt) / 1000;
          const moving = since - (lesson.landed - lesson.released) - HOLD;
          const u = props.current.still ? 1 : Math.min(1, Math.max(0, moving / AWAY));
          away = u ** 1.35 * (1 - u) + (1 - (1 - u) ** 2) * u;
          built.draw(at(lesson, props.current.still ? lesson.landed + 0.4 : (lesson.released + since) % lesson.length), away);
          over = u === 1;
          if (!noticed && (over || moving > NOTICE)) {
            noticed = true;
            setState("noticed");
          }
        }

        context.drawImage(film, 0, 0);
        context.fillStyle = corners;
        context.fillRect(0, 0, SIZE, SIZE);
        if (!holding) hint(context, built.place(START.y + 0.045, START.z), built.place(CUP, 0.1), (now - begun) / 1000);
        stamp(context, clock(hours, minutes, ((now - begun) / 1000) % 60), 12, 10);
        if (away > 0.3) detect(context, built.first(), "You taught this one");
        context.drawImage(noise, -Math.random() * SIZE * 0.25, -Math.random() * SIZE * 0.25);
        return over;
      };

      const loop = async () => {
        if (signal.aborted) return;
        const now = performance.now();
        const over = record(now);
        const photo = await new Promise<Blob | null>((resolve) => sensor.toBlob(resolve, "image/jpeg", QUALITY));
        const frame = photo && (await createImageBitmap(photo).catch(() => null));
        if (signal.aborted) return;
        screen.drawImage(frame ?? sensor, 0, 0);
        frame?.close();
        if (now === begun || !screen.canvas.dataset.ready) {
          screen.canvas.dataset.ready = "true";
          setState((before) => (before === "loading" ? "ready" : before));
        }
        if (over && !finished) {
          finished = true;
          props.current.onEnd(results[lesson!.outcome], sensor.toDataURL("image/jpeg", 0.7));
        }
        if (over && (props.current.still || performance.now() - taughtAt > REST * 1000)) return;
        setTimeout(() => requestAnimationFrame(() => loop().catch(fail)), Math.max(0, FRAME - 8 - (performance.now() - now)));
      };
      await loop();
    };

    start().catch(fail);
    return () => {
      abort.abort();
      clearTimeout(timeout);
      letGo.current = () => {};
      world?.dispose();
    };
  }, []);

  return (
    <div className="feed screen">
      {state === "loading" && (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="feed-picture" src={poster} alt="" width={SIZE} height={SIZE} />
      )}
      <canvas
        ref={canvas}
        width={SIZE}
        height={SIZE}
        role="img"
        aria-label="A robot arm on a desk, holding an egg. An empty egg cup is on the right. After the lesson, the camera backs away to show thousands of robots in cubicles, all copying it."
      />
      <button
        ref={grip}
        type="button"
        className="grip"
        hidden={state === "taught" || state === "noticed"}
        aria-label="The robot’s hand. Move it with the arrow keys, then press Enter to let go of the egg."
      />
      {state === "noticed" && (
        <Notice
          app="Robot training"
          title={`Thank you for training robot ${count(ROBOT)}.`}
          text={`We’ve shown the other ${count(ROBOTS - 1)} how you did it.`}
        />
      )}
    </div>
  );
}
