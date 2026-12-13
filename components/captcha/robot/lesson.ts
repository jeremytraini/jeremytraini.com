/*
 * What the visitor taught, and what happens to the egg because of it. Everything is worked out from
 * the recording, so one robot and eight hundred million of them play it back exactly the same.
 */

import type { Outcome } from "@/lib/captcha";

/** The egg moves in one upright plane, this far in front of the robot. */
export const PLANE = 0.48;
export const CUP = 0.25;
export const START = { y: -0.2, z: 0.2 };
/** The middle of the egg when it is sitting in the cup, standing on the desk, and lying on it. */
export const SEAT = 0.062;
export const STAND = 0.0295;
const LYING = 0.0215;
const GRAVITY = 9.8;
export const GRIPPED = 0.0205;
export const OPEN = 0.039;

export interface Sample {
  /** Seconds since the start. */
  t: number;
  y: number;
  z: number;
  angles: number[];
}

export interface Lesson {
  samples: Sample[];
  /** When the fingers opened. */
  released: number;
  landed: number;
  /** When the next go starts. */
  length: number;
  outcome: Outcome;
}

const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

/** Keeps the egg above the desk and the cup, and in the picture. */
export function allowed(y: number, z: number) {
  const gap = Math.abs(y - CUP);
  // Close enough counts, so it can be done with a thumb.
  const over = gap < 0.03;
  const floor = over ? SEAT : gap < 0.055 ? 0.084 : 0.034;
  const pull = over ? clamp((0.15 - z) / 0.05, 0, 1) : 0;
  return { y: clamp(y + (CUP - y) * pull, -0.31, 0.31), z: clamp(z, floor, 0.4) };
}

/** Where the egg ends up if it is let go of here, and how long it takes to get there. */
export function drop(y: number, z: number) {
  const gap = Math.abs(y - CUP);
  const overCup = gap < 0.012;
  const bottom = overCup ? SEAT : STAND;
  const height = Math.max(0, z - bottom);
  const outcome: Outcome = overCup && height < 0.05 ? "cup" : height > 0.05 || gap < 0.045 ? "broken" : "beside";
  return { outcome, seconds: Math.sqrt((2 * height) / GRAVITY) };
}

const LONGEST = 2.6;
/** How long the hand waits after letting go, then how long it takes to go back for another egg. */
const WAIT = 0.55;
const RETURN = 0.75;

/** Tidies up a recording so it starts straight away and isn’t too slow to watch. */
export function teach(recording: Sample[]): Lesson {
  const from = recording[0].t;
  const speed = Math.max(1, (recording[recording.length - 1].t - from) / LONGEST);
  const samples = recording.map((sample) => ({ ...sample, t: (sample.t - from) / speed + 0.2 }));
  const last = samples[samples.length - 1];
  const { outcome, seconds } = drop(last.y, last.z);
  const landed = last.t + 0.06 + seconds;
  return { samples, released: last.t, landed, length: landed + WAIT + RETURN, outcome };
}

export interface Moment {
  angles: number[];
  open: number;
  egg: { y: number; z: number; tilt: number; whole: boolean };
  /** How far the broken egg has spread, from 0 to 1. */
  splat: number;
}

export function at(lesson: Lesson, t: number): Moment {
  const { samples, released, landed, outcome } = lesson;
  let i = samples.findIndex((sample) => sample.t > t);
  if (i < 0) i = samples.length - 1;
  const [a, b] = [samples[Math.max(0, i - 1)], samples[i]];
  const mix = b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 1;
  const between = (from: number, to: number) => from + (to - from) * mix;
  const held = { y: between(a.y, b.y), z: between(a.z, b.z) };
  const back = clamp((t - landed - WAIT) / RETURN, 0, 1) ** 2 * (3 - 2 * clamp((t - landed - WAIT) / RETURN, 0, 1));
  const moment: Moment = {
    angles: a.angles.map((angle, joint) => between(angle, b.angles[joint]) * (1 - back) + samples[0].angles[joint] * back),
    open: GRIPPED + (OPEN - GRIPPED) * clamp((t - released) / 0.09, 0, 1) * (1 - back),
    egg: { ...held, tilt: 0, whole: true },
    splat: 0,
  };
  if (t <= released + 0.06) return moment;

  const last = samples[samples.length - 1];
  const fallen = t - released - 0.06;
  moment.egg = { y: last.y, z: last.z - 0.5 * GRAVITY * fallen ** 2, tilt: 0, whole: true };
  if (t < landed) return moment;
  const since = t - landed;
  if (outcome === "cup") moment.egg = { y: CUP, z: SEAT, tilt: Math.sin(since * 30) * 0.06 * Math.exp(-since * 9), whole: true };
  else if (outcome === "broken") {
    moment.egg.whole = false;
    moment.splat = 1 - Math.exp(-since * 14);
  } else {
    // It falls over and rolls away a little.
    const over = 1 - Math.exp(-since * 6);
    const side = last.y > 0.3 ? -1 : 1;
    moment.egg = { y: last.y + side * 0.045 * over, z: STAND + (LYING - STAND) * over, tilt: side * (Math.PI / 2) * over, whole: true };
  }
  return moment;
}

/** Time, distance across and height, in whole milliseconds and millimetres, short enough to store. */
export function shorten({ samples }: Lesson) {
  const every = Math.max(1, Math.ceil(samples.length / 59));
  return samples
    .filter((_, i) => i % every === 0 || i === samples.length - 1)
    .flatMap(({ t, y, z }) => [t * 1000, y * 1000, z * 1000].map(Math.round));
}
