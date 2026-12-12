import floor from "@/data/captcha-floor.json";
import { SIZE, type Scene } from "./Screen";

/*
 * The vacuum's run, from the camera on the living room ceiling. The cat knocks the paint over, and
 * then the vacuum does exactly as it was told: it covers every bit of floor it can reach without
 * touching a square that was picked.
 *
 * The floor is 16 x 16 cells, so each square of the question is 4 x 4. The vacuum is one cell wide.
 */

type Cell = [row: number, column: number];

const CELLS = 16;
const CELL = SIZE / CELLS;
const HOME: Cell = [10, 14];
/** Where it parks, which isn't quite the middle of a cell. */
const DOCKED = [9.62, 14.3];
const MOVES: Cell[] = [[0, -1], [-1, 0], [1, 0], [0, 1]];

/** Seconds: zoom in on the cat, clip, zoom out, skip ahead, all done. */
const ZOOM = .25;
const CLIP_AT = .8;
const CLIP = 2.4;
const OUT = CLIP_AT + CLIP + .35;
const RUN = OUT + .65;
const RUN_FOR = 3.8;
const DONE = RUN + RUN_FOR;
/** Left, top and size of the part of the picture the clip covers. */
const CLOSE_UP = [896 / 1536, 240 / 1536, 640 / 1536];
/** The picture of the vacuum has a margin for its shadow. */
const ROBOT = CELL * 1.3;

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);
const key = ([row, column]: Cell) => row * CELLS + column;
export const squareOf = ([row, column]: Cell) => Math.floor(row / 4) * 4 + Math.floor(column / 4) + 1;
const at = ([row, column]: Cell) => floor[row]?.[column] ?? "#";

/** The way round: the paint first, then everything else in lanes. Empty when there is nowhere to go. */
export function plan(picked: string[]) {
  const avoid = new Set(picked.map(Number));
  const open = (cell: Cell) => at(cell) !== "#" && !avoid.has(squareOf(cell));

  const search = (from: Cell, wanted: (cell: Cell) => boolean, allowed: (cell: Cell) => boolean): Cell[] | null => {
    const before = new Map<number, Cell | null>([[key(from), null]]);
    const queue = [from];
    for (const cell of queue) {
      if (wanted(cell)) {
        const path: Cell[] = [];
        for (let step: Cell | null = cell; step; step = before.get(key(step)) ?? null) path.unshift(step);
        return path;
      }
      for (const [down, across] of MOVES) {
        const next: Cell = [cell[0] + down, cell[1] + across];
        if (before.has(key(next)) || !allowed(next)) continue;
        before.set(key(next), cell);
        queue.push(next);
      }
    }
    return null;
  };

  // If its own charger is off limits, it leaves by the shortest way and doesn't come back.
  const path = search(HOME, open, (cell) => at(cell) !== "#");
  if (!path) return [];
  const seen = new Set<number>(path.map(key));
  const go = (steps: Cell[] | null) => {
    steps?.slice(1).forEach((cell) => { path.push(cell); seen.add(key(cell)); });
    return Boolean(steps);
  };
  // The floor it crossed before it got to the paint still needs doing.
  if (go(search(path[path.length - 1], (cell) => at(cell) === "p", open))) seen.clear();

  let [down, across]: Cell = [0, -1];
  for (;;) {
    const here = path[path.length - 1];
    const fresh = (move: Cell) => {
      const cell: Cell = [here[0] + move[0], here[1] + move[1]];
      return open(cell) && !seen.has(key(cell));
    };
    const move = [[down, across] as Cell, ...MOVES].find(fresh);
    if (move) {
      [down, across] = move;
      go([here, [here[0] + down, here[1] + across]]);
    } else if (!go(search(here, (cell) => !seen.has(key(cell)), open))) break;
  }
  if (open(HOME)) go(search(path[path.length - 1], (cell) => key(cell) === key(HOME), open));
  return path.length > 1 ? path : [];
}

/** The same scatter every time. */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

const two = (n: number) => String(n).padStart(2, "0");

export function clean(picked: string[]): Scene {
  const path = plan(picked);
  const avoid = new Set(picked.map(Number));
  const start = path.findIndex((cell) => at(cell) === "p" && !avoid.has(squareOf(cell)));
  const painted = path.length > 0 && start >= 0;
  const squares = picked.length === 1 ? "the square" : `all ${picked.length} squares`;
  const result = !path.length ? "It avoided every square, so it stayed home."
    : !painted ? "It avoided the paint, to everyone’s surprise."
    : !picked.length ? "It didn’t miss a spot."
    : `It avoided ${squares} you picked.`;
  const opened = new Date().setHours(14, 2, 11);

  let paint: CanvasRenderingContext2D | null = null;
  let tidy: CanvasRenderingContext2D | null = null;
  let done = 0;

  const layer = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = SIZE;
    return canvas.getContext("2d")!;
  };
  const place = (i: number) => ((i === 0 || i === path.length - 1) && key(path[i]) === key(HOME) ? DOCKED : path[i]);
  const point = (distance: number) => {
    const i = Math.min(path.length - 1, Math.floor(distance));
    const [from, to] = [place(i), place(Math.min(path.length - 1, i + 1))];
    const [x, y] = [1, 0].map((axis) => (from[axis] + (to[axis] - from[axis]) * Math.min(1, distance - i) + .5) * CELL);
    return { x, y, angle: Math.atan2(to[0] - from[0], to[1] - from[1]) };
  };

  /** Lays down everything the vacuum did since the last frame. */
  function drive(to: number, cleaned: CanvasImageSource) {
    if (!paint) {
      paint = layer();
      tidy = layer();
      // Not one drop in a square that was picked.
      paint.beginPath();
      for (let square = 1; square <= 16; square++) {
        if (!avoid.has(square)) paint.rect(((square - 1) % 4) * CELL * 4, Math.floor((square - 1) / 4) * CELL * 4, CELL * 4, CELL * 4);
      }
      paint.clip();
    }
    for (; done < to; done = Math.min(to, done + .25)) {
      const [from, next] = [point(done), point(Math.min(to, done + .25))];
      const [row, column] = path[Math.min(path.length - 1, Math.round(done))];
      if (!avoid.has(squareOf([row, column]))) {
        const scale = (cleaned as HTMLImageElement).width / CELLS;
        tidy!.drawImage(cleaned, column * scale, row * scale, scale, scale, column * CELL, row * CELL, CELL, CELL);
      }
      if (!painted || done < start) continue;
      // Each stroke reaches half a vacuum further, because the front of it gets there first.
      const angle = Math.atan2(next.y - from.y, next.x - from.x);
      const [ahead, aside] = [[Math.cos(angle), Math.sin(angle)], [-Math.sin(angle), Math.cos(angle)]];
      const strands = 12;
      for (let i = 0; i < strands; i++) {
        const across = ((i + .5) / strands - .5) * CELL;
        const light = 24 * noise(i * 3.1 + 1) + 10 * Math.sin(done * (.4 + noise(i) * .5) + i * 2) + 14 * clamp((done - start) / 150);
        paint.strokeStyle = `rgb(${20 + light} ${84 + light} ${170 + light * .6})`;
        paint.lineWidth = CELL / strands + 1;
        paint.beginPath();
        paint.moveTo(from.x + aside[0] * across, from.y + aside[1] * across);
        paint.lineTo(next.x + aside[0] * across + ahead[0] * CELL * .5, next.y + aside[1] * across + ahead[1] * CELL * .5);
        paint.stroke();
      }
    }
  }

  return {
    pictures: ["room/room.webp", "room/spilt.webp", "room/later.webp", "room/clean.webp", "room/furniture.webp", "room/robot.webp"],
    clip: { file: "room/cat.mp4", at: CLIP_AT, seconds: CLIP, last: "room/cat-end.webp" },
    seconds: DONE + 1,
    notice: path.length
      ? { low: true, at: DONE + .3, app: "Robot vacuum", title: "Cleaning complete", text: "Finished in 1 hr 4 min. No problems found." }
      : { low: true, at: RUN + 1, app: "Robot vacuum", title: "Cleaning complete", text: "0 m² cleaned. No problems found." },
    result,
    label: `The living room from a camera on the ceiling. The cat knocks a pot of blue paint over, then the robot vacuum sets off. ${painted ? "It spreads the paint over the whole floor, apart from the squares you picked. " : ""}${result}`,

    draw(context, show, write, seconds) {
      const running = seconds >= RUN;
      const park = (x: number, y: number, angle: number) => {
        context.save();
        context.translate(x, y);
        context.rotate(angle);
        context.drawImage(show("room/robot.webp"), -ROBOT / 2, -ROBOT / 2, ROBOT, ROBOT);
        context.restore();
      };
      let clock = opened + Math.min(seconds, RUN) * 1000;

      if (!running) {
        const t = seconds < OUT ? ease(clamp((seconds - ZOOM) / (CLIP_AT - ZOOM))) : 1 - ease(clamp((seconds - OUT) / .45));
        const size = CLOSE_UP[2] ** t;
        const [left, top] = [0, 1].map((i) => (CLOSE_UP[i] * (1 - size)) / (1 - CLOSE_UP[2]));
        const scale = SIZE / size;
        context.drawImage(show(seconds < CLIP_AT ? "room/room.webp" : "room/spilt.webp"), -left * scale, -top * scale, scale, scale);
        if (seconds >= CLIP_AT && seconds < OUT) context.drawImage(show("room/cat.mp4"), 0, 0, SIZE, SIZE);
      } else {
        // Slow enough to follow at first, then the rest of the afternoon at once.
        const t = clamp((seconds - RUN) / RUN_FOR);
        const distance = (path.length - 1) * t ** 1.7;
        clock += 60_000 * (6 + 64 * t ** 1.4);
        context.drawImage(show("room/later.webp"), 0, 0, SIZE, SIZE);
        if (path.length) {
          const to = t >= 1 ? path.length - 1 : Math.min(path.length - 1, distance);
          drive(to, show("room/clean.webp"));
          context.drawImage(tidy!.canvas, 0, 0);
          // Thin enough to see the boards through, and darker where the room is in shade.
          context.globalCompositeOperation = "multiply";
          context.globalAlpha = .55;
          context.drawImage(paint!.canvas, 0, 0);
          context.globalCompositeOperation = "source-over";
          context.globalAlpha = .66;
          context.drawImage(paint!.canvas, 0, 0);
          context.globalAlpha = 1;

          const { x, y, angle } = point(to);
          park(x, y, t >= 1 && key(path[path.length - 1]) === key(HOME) ? Math.PI : angle);
          context.drawImage(show("room/furniture.webp"), 0, 0, SIZE, SIZE);
        }
        if (!path.length) park((DOCKED[1] + .5) * CELL, (DOCKED[0] + .5) * CELL, Math.PI);
        if (t < 1 && path.length) write("900X", -14, 12);
      }

      const now = new Date(clock);
      write("LIVING ROOM", 14, 12);
      write(`${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`, 14, -12);
    },
  };
}
