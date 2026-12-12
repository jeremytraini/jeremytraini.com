/*
 * The vacuum's run, seen from the ceiling camera. Everything the visitor marked is driven around,
 * everything else is driven into, so each combination of answers plays out differently.
 *
 * Distances are metres on the floor, with the origin under the camera and y pointing up the picture.
 */

type Point = [number, number];
export type Thing = "dock" | "paint" | "lego" | "pad" | "plant" | "cat" | "yarn" | "mug" | "sock";

/** Where each thing sits. Matches the 3D room the pictures were rendered from. */
const PLACES: Record<Thing, Point> = {
  dock: [1.98, -0.62],
  paint: [1.66, 0.5],
  lego: [0.98, 0.72],
  pad: [-0.18, 1.2],
  plant: [-1.5, 1.14],
  cat: [-0.5, 0.08],
  yarn: [-1.02, -1.02],
  mug: [-0.02, -1.1],
  sock: [1.0, -0.98],
};

const ROUTE: Exclude<Thing, "dock">[] = ["paint", "lego", "pad", "plant", "cat", "yarn", "mug", "sock"];

/** How wide a berth a marked thing gets. */
const KEEP_OUT: Record<Thing, number> = {
  dock: 0.42, paint: 0.38, lego: 0.24, pad: 0.3, plant: 0.26, cat: 0.4, yarn: 0.22, mug: 0.2, sock: 0.24,
};

/** The way past each thing, as offsets from it. */
const DETOURS: Record<Exclude<Thing, "dock">, Point[]> = {
  paint: [[-0.52, -0.56], [-0.62, -0.2]],
  lego: [[-0.06, -0.56], [-0.6, -0.14]],
  pad: [[0.44, -0.42], [-0.16, -0.53], [-0.52, -0.3]],
  plant: [[0.58, -0.06], [0.36, -0.54]],
  cat: [[-0.52, 0.5], [-0.76, -0.1], [-0.48, -0.6]],
  yarn: [[0.04, 0.52], [0.5, 0.3]],
  mug: [[-0.24, 0.42], [0.24, 0.42]],
  sock: [[-0.22, 0.46], [0.34, 0.4]],
};

const LOG: Record<Thing, string> = {
  dock: "Charger avoided",
  paint: "Mopping mode on",
  lego: "Small debris collected",
  pad: "Player 2 connected",
  plant: "Extra dirt found",
  cat: "Passenger detected",
  yarn: "Towing: 1 item",
  mug: "Mop water topped up",
  sock: "Sock collected, 1 of 2",
};

/** Half the floor the camera can see. */
const HALF = 2.359;
const RADIUS = 0.2;
const SPEED = 1.25;
const BOARDING = 0.45;
const TAU = Math.PI * 2;

const u = (x: number) => 0.5 + x / (2 * HALF);
const v = (y: number) => 0.5 - y / (2 * HALF);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));
const ease = (t: number) => t * t * (3 - 2 * t);
/** The same scatter every time, so a run can be replayed. */
const noise = (n: number) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

interface Stop {
  at: number;
  thing: Thing;
}

/** A smooth path through every unmarked thing and around every marked one. */
export function plan(marked: Set<Thing>) {
  const points: Point[] = [[PLACES.dock[0] - 0.12, PLACES.dock[1]], [1.52, -0.45]];
  const hits: { thing: Thing; index: number }[] = [];

  ROUTE.forEach((thing) => {
    const place = PLACES[thing];
    if (!marked.has(thing)) {
      hits.push({ thing, index: points.length });
      points.push(place);
      return;
    }
    const side = DETOURS[thing].map(([x, y]): Point => [place[0] + x, place[1] + y]);
    points.push(...side);
  });

  if (marked.has("dock")) points.push([1.5, -0.75], [1.42, -0.2], [1.62, 0.02], [1.6, -0.2]);
  else points.push([1.55, -0.72], [PLACES.dock[0] - 0.12, PLACES.dock[1]]);

  const path: Point[] = [];
  const marks: number[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    marks.push(path.length);
    const steps = Math.max(6, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 0.012));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const spline = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
      path.push([spline(p0[0], p1[0], p2[0], p3[0]), spline(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  path.push(points[points.length - 1]);

  const length = [0];
  for (let i = 1; i < path.length; i++) {
    length.push(length[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  }
  // Contact is with the front of the robot, not its middle. The cat is bigger, and gets on well before that.
  const reach = (thing: Thing) => RADIUS + (thing === "cat" ? 0.34 : 0);
  const stops: Stop[] = hits.map(({ thing, index }) => ({ thing, at: Math.max(0.05, length[marks[index]] - reach(thing)) }));
  return { path, length, stops, total: length[length.length - 1] };
}

export interface Patch {
  src: string;
  /** Left, top, width and height as fractions of the picture. */
  box: [number, number, number, number];
}

export interface Pictures {
  floor: HTMLImageElement;
  /** White where furniture stands over the floor. */
  furniture: HTMLImageElement;
  robot: HTMLImageElement;
  rider: HTMLImageElement;
  things: Partial<Record<Thing, { image: HTMLImageElement; box: Patch["box"] }>>;
}

export interface Summary {
  painted: number;
  hit: Thing[];
}

interface Brick { x: number; y: number; a: number; vx: number; vy: number; va: number; color: string; long: boolean }

const BRICKS = ["#b8201c", "#1f4fa8", "#e0a31c", "#1f7a36", "#e9e9e6", "#dd5c17"];

export function createRun(pictures: Pictures, marked: Set<Thing>, onLog: (line: string) => void) {
  const { path, length, stops, total } = plan(marked);
  const size = 1152;
  const layer = () => {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    return canvas.getContext("2d")!;
  };
  const px = (metres: number) => (metres / (2 * HALF)) * size;

  // Wet things multiply into the floor; loose dirt and wool sit on top of it.
  const wet = layer();
  const loose = layer();
  const top = layer();
  top.drawImage(pictures.furniture, 0, 0, size, size);
  top.globalCompositeOperation = "source-in";
  top.drawImage(pictures.floor, 0, 0, size, size);

  const coverage = new Uint8Array(96 * 96);
  const hit: Thing[] = [];
  const bricks: Brick[] = [];
  const cable: Point[] = [];
  let travelled = 0;
  let next = 0;
  let trail: { color: [number, number, number]; since: number; strength: number } | null = null;
  let yarnFrom = -1;
  let spin = 0;
  let wobble = 0;
  /** Counts down while the robot waits for the cat to get on. */
  let boarding = 0;
  let last: Point = path[0];
  let heading = Math.PI;
  let zoom = 1;
  let focus: Point = [0, 0];
  let warned = false;

  const at = (distance: number) => {
    let low = 0;
    let high = length.length - 1;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (length[middle] < distance) low = middle + 1;
      else high = middle;
    }
    return path[low];
  };

  function smear(from: Point, to: Point, angle: number) {
    if (!trail) return;
    const age = travelled - trail.since;
    const fade = trail.strength * lerp(1, 0.42, clamp(age / 6, 0, 1));
    const [r, g, b] = trail.color;
    const strands = 22;
    wet.lineCap = "butt";
    for (let i = 0; i < strands; i++) {
      const across = (i / (strands - 1) - 0.5) * 2;
      const streak = 0.5 + 0.5 * noise(i * 3.1) + 0.35 * Math.sin(travelled * (3 + noise(i) * 6) + i);
      const alpha = clamp(fade * streak * (1 - Math.abs(across) ** 8 * 0.6), 0, 0.96);
      const ox = -Math.sin(angle) * across * RADIUS * 0.84;
      const oy = Math.cos(angle) * across * RADIUS * 0.84;
      wet.strokeStyle = `rgba(${r},${g},${b},${alpha})`;
      wet.lineWidth = px((RADIUS * 1.85) / strands) * (0.9 + noise(i + 40) * 0.5);
      wet.beginPath();
      wet.moveTo(u(from[0] + ox) * size, v(from[1] + oy) * size);
      wet.lineTo(u(to[0] + ox) * size, v(to[1] + oy) * size);
      wet.stroke();
    }
    for (let i = -5; i <= 5; i++) {
      const cx = Math.floor(u(to[0] - Math.sin(angle) * (i / 5) * RADIUS * 0.84) * 96);
      const cy = Math.floor(v(to[1] + Math.cos(angle) * (i / 5) * RADIUS * 0.84) * 96);
      if (cx >= 0 && cy >= 0 && cx < 96 && cy < 96) coverage[cy * 96 + cx] = 1;
    }
  }

  function blob(context: CanvasRenderingContext2D, [x, y]: Point, radius: number, color: string, seed: number) {
    context.fillStyle = color;
    context.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * TAU;
      const r = radius * (1 + 0.16 * Math.sin(a * 3 + seed) + 0.1 * Math.sin(a * 5 + seed * 2));
      context.lineTo(u(x + Math.cos(a) * r) * size, v(y + Math.sin(a) * r) * size);
    }
    context.fill();
  }

  function dirt([x, y]: Point, spread: number, count: number, seed: number) {
    for (let i = 0; i < count; i++) {
      const a = noise(seed + i) * TAU;
      const r = spread * noise(seed + i * 1.7) ** 0.8;
      const s = px(0.004 + 0.011 * noise(seed + i * 2.3) ** 2);
      loose.fillStyle = ["#2e2019", "#45301f", "#241811", "#5b3f29"][i % 4];
      loose.fillRect(u(x + Math.cos(a) * r) * size, v(y + Math.sin(a) * r) * size, s, s * (0.6 + noise(i)));
    }
  }

  function touch(thing: Thing, position: Point, angle: number) {
    hit.push(thing);
    onLog(LOG[thing]);
    wobble = 0.4;
    if (thing === "paint") {
      blob(wet, [position[0] + Math.cos(angle) * 0.1, position[1] + 0.02], 0.26, "rgba(34,94,170,.94)", 2);
      for (let i = 0; i < 26; i++) {
        const a = noise(i + 5) * TAU;
        const r = 0.25 + noise(i + 60) * 0.28;
        blob(wet, [position[0] + Math.cos(a) * r, position[1] + Math.sin(a) * r], 0.004 + noise(i + 9) * 0.016, "rgba(34,94,170,.94)", i);
      }
      trail = { color: [34, 94, 170], since: travelled, strength: 0.95 };
    }
    if (thing === "mug") {
      const color = trail ? "rgba(96,62,40,.72)" : "rgba(112,70,40,.7)";
      blob(wet, [position[0] + Math.cos(angle) * 0.16, position[1] + 0.03], 0.13, color, 4);
      trail ??= { color: [124, 82, 52], since: travelled, strength: 0.62 };
    }
    if (thing === "plant") dirt([position[0] - 0.14, position[1] - 0.02], 0.34, 420, 3);
    if (thing === "yarn") yarnFrom = travelled;
    if (thing === "sock") spin = 1;
    if (thing === "cat") boarding = BOARDING;
    if (thing === "lego") {
      for (let i = 0; i < 26; i++) {
        const a = noise(i * 1.3) * TAU;
        const r = noise(i * 2.9) * 0.17;
        const push = angle + (noise(i * 4.1) - 0.5) * 2.4;
        const speed = 0.5 + noise(i * 5.7) * 1.5;
        bricks.push({
          x: PLACES.lego[0] + Math.cos(a) * r, y: PLACES.lego[1] + Math.sin(a) * r, a: a * 3,
          vx: Math.cos(push) * speed, vy: Math.sin(push) * speed, va: (noise(i * 7.3) - 0.5) * 22,
          color: BRICKS[i % BRICKS.length], long: i % 3 !== 0,
        });
      }
    }
    if (thing === "pad") for (let i = 0; i < 16; i++) cable.push([position[0] + i * 0.012, position[1] + Math.sin(i) * 0.04]);
  }

  /** Moves everything on by `seconds`. Returns false once the robot has stopped. */
  function step(seconds: number) {
    const arriving = clamp((total - travelled) / 0.35, 0.25, 1);
    const leaving = clamp(travelled / 0.25, 0.3, 1);
    if (boarding > 0) boarding = Math.max(0, boarding - seconds);
    else if (spin > 0) spin = Math.max(0, spin - seconds * 1.4);
    else travelled = Math.min(total, travelled + seconds * SPEED * arriving * leaving);
    wobble = Math.max(0, wobble - seconds);

    const now = at(travelled);
    const moved = Math.hypot(now[0] - last[0], now[1] - last[1]);
    if (moved > 0.0005) {
      heading = Math.atan2(now[1] - last[1], now[0] - last[0]);
      smear(last, now, heading);
      if (hit.includes("plant") && travelled - (stops.find(({ thing }) => thing === "plant")?.at ?? 0) < 2.2) {
        dirt(now, RADIUS * 0.8, 5, travelled * 100);
      }
      if (yarnFrom >= 0) {
        const bend = (d: number) => Math.sin(d * 9) * 0.03 + Math.sin(d * 23) * 0.012;
        const side = heading + Math.PI / 2;
        const before = travelled - moved;
        for (const [color, width, shift] of [["rgba(0,0,0,.28)", 0.012, 0.006], ["#a8241c", 0.0105, 0]] as const) {
          loose.strokeStyle = color;
          loose.lineWidth = px(width);
          loose.lineCap = "round";
          loose.beginPath();
          loose.moveTo(u(last[0] + Math.cos(side) * bend(before) + shift) * size, v(last[1] + Math.sin(side) * bend(before) - shift) * size);
          loose.lineTo(u(now[0] + Math.cos(side) * bend(travelled) + shift) * size, v(now[1] + Math.sin(side) * bend(travelled) - shift) * size);
          loose.stroke();
        }
      }
    }
    last = now;

    while (next < stops.length && travelled >= stops[next].at) touch(stops[next++].thing, now, heading);
    if (!warned && marked.has("dock") && travelled > total - 0.8) {
      warned = true;
      onLog(LOG.dock);
    }

    for (const brick of bricks) {
      brick.x = clamp(brick.x + brick.vx * seconds, -1.9, 2.1);
      brick.y = clamp(brick.y + brick.vy * seconds, -1.35, 1.6);
      brick.a += brick.va * seconds;
      const drag = Math.exp(-3.2 * seconds);
      brick.vx *= drag;
      brick.vy *= drag;
      brick.va *= drag;
      const [dx, dy] = [brick.x - now[0], brick.y - now[1]];
      const gap = Math.hypot(dx, dy);
      if (gap < RADIUS && gap > 0) {
        brick.x = now[0] + (dx / gap) * RADIUS;
        brick.y = now[1] + (dy / gap) * RADIUS;
        brick.vx += (dx / gap) * 0.5;
        brick.vy += (dy / gap) * 0.5;
      }
    }

    if (cable.length) {
      cable[0] = [now[0] - Math.cos(heading) * RADIUS * 0.8, now[1] - Math.sin(heading) * RADIUS * 0.8];
      for (let i = 1; i < cable.length; i++) {
        const [dx, dy] = [cable[i][0] - cable[i - 1][0], cable[i][1] - cable[i - 1][1]];
        const gap = Math.hypot(dx, dy) || 1;
        if (gap > 0.042) cable[i] = [cable[i - 1][0] + (dx / gap) * 0.042, cable[i - 1][1] + (dy / gap) * 0.042];
      }
    }

    // Follow the robot closely, then pull back to show the state of the room.
    const ending = ease(clamp((total - travelled) / 0.9, 0, 1));
    const starting = ease(clamp(travelled / 0.7, 0, 1));
    zoom = lerp(1, 1.75, Math.min(ending, starting));
    const reach = HALF * (1 - 1 / zoom);
    const pull = 1 - Math.exp(-5 * seconds);
    focus = [lerp(focus[0], now[0], pull), lerp(focus[1], now[1], pull)];
    focus = [clamp(focus[0], -reach, reach), clamp(focus[1], -reach, reach)];
    return travelled < total || spin > 0 || boarding > 0;
  }

  function draw(context: CanvasRenderingContext2D, width: number) {
    const scale = width * zoom;
    const X = (x: number) => (u(x) - u(focus[0])) * scale + width / 2;
    const Y = (y: number) => (v(y) - v(focus[1])) * scale + width / 2;
    const M = (metres: number) => (metres / (2 * HALF)) * scale;
    const full = [X(-HALF), Y(HALF), scale, scale] as const;

    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 1;
    context.drawImage(pictures.floor, ...full);
    for (const [name, thing] of Object.entries(pictures.things) as [Thing, { image: HTMLImageElement; box: Patch["box"] }][]) {
      const hopping = name === "cat" && boarding > 0;
      if (hit.includes(name) && !["paint", "plant"].includes(name) && !hopping) continue;
      let [left, upper, w, h] = thing.box;
      if (hopping) {
        // Shrink towards the robot, where the riding cat fades in.
        const t = ease(1 - boarding / BOARDING);
        left = lerp(left, u(last[0]) - w * 0.3, t);
        upper = lerp(upper, v(last[1]) - h * 0.3, t);
        w = lerp(w, w * 0.6, t);
        h = lerp(h, h * 0.6, t);
        context.globalAlpha = 1 - t ** 3;
      }
      context.drawImage(thing.image, full[0] + left * scale, full[1] + upper * scale, w * scale, h * scale);
      context.globalAlpha = 1;
    }
    context.globalCompositeOperation = "multiply";
    context.drawImage(wet.canvas, ...full);
    context.globalCompositeOperation = "source-over";
    context.globalAlpha = 0.35;
    context.drawImage(wet.canvas, ...full);
    context.globalAlpha = 1;
    context.drawImage(loose.canvas, ...full);

    for (const thing of marked) {
      if (thing === "dock") continue;
      const [x, y] = PLACES[thing];
      context.beginPath();
      context.arc(X(x), Y(y), M(KEEP_OUT[thing]), 0, TAU);
      context.fillStyle = "rgba(255,59,48,.13)";
      context.fill();
      context.setLineDash([M(0.05), M(0.035)]);
      context.lineWidth = Math.max(1.5, M(0.012));
      context.strokeStyle = "rgba(255,69,58,.95)";
      context.stroke();
      context.setLineDash([]);
    }

    for (const brick of bricks) {
      context.save();
      context.translate(X(brick.x), Y(brick.y));
      context.rotate(-brick.a);
      const [w, h] = [M(brick.long ? 0.07 : 0.036), M(0.036)];
      context.fillStyle = "rgba(0,0,0,.35)";
      context.fillRect(-w / 2 + M(0.006), -h / 2 + M(0.008), w, h);
      context.fillStyle = brick.color;
      context.fillRect(-w / 2, -h / 2, w, h);
      context.fillStyle = "rgba(255,255,255,.28)";
      for (let i = 0; i < (brick.long ? 4 : 2); i++) {
        for (let j = 0; j < 2; j++) {
          context.beginPath();
          context.arc(-w / 2 + M(0.0088) + i * M(0.0176), -h / 2 + M(0.009) + j * M(0.018), M(0.0052), 0, TAU);
          context.fill();
        }
      }
      context.restore();
    }

    if (cable.length) {
      for (const [color, shift, w] of [["rgba(0,0,0,.3)", 0.01, 0.014], ["#17181a", 0, 0.011]] as const) {
        context.strokeStyle = color;
        context.lineWidth = M(w);
        context.lineJoin = context.lineCap = "round";
        context.beginPath();
        cable.forEach(([x, y]) => context.lineTo(X(x + shift), Y(y - shift)));
        context.stroke();
      }
      const [end, before] = [cable[cable.length - 1], cable[cable.length - 2]];
      context.save();
      context.translate(X(end[0]), Y(end[1]));
      context.rotate(-Math.atan2(end[1] - before[1], end[0] - before[0]) + Math.PI / 2);
      const [w, h] = [M(0.19), M(0.085)];
      context.fillStyle = "rgba(0,0,0,.35)";
      context.beginPath();
      context.roundRect(-w / 2 + M(0.008), -h / 2 + M(0.01), w, h, h / 2);
      context.fill();
      context.fillStyle = "#c9c8c3";
      context.beginPath();
      context.roundRect(-w / 2, -h / 2, w, h, h / 2);
      context.fill();
      context.fillStyle = "#4b4b50";
      context.fillRect(-w * 0.35, -h * 0.1, w * 0.17, h * 0.2);
      context.fillRect(-w * 0.3, -h * 0.27, w * 0.06, h * 0.54);
      ["#b3202a", "#3c5bb0"].forEach((color, i) => {
        context.fillStyle = color;
        context.beginPath();
        context.arc(w * (0.2 + i * 0.12), h * (0.1 - i * 0.2), h * 0.12, 0, TAU);
        context.fill();
      });
      context.restore();
    }

    const riding = hit.includes("cat");
    const angle = heading + spin * TAU * 2 + Math.sin(wobble * 60) * wobble * 0.2;
    context.save();
    context.translate(X(last[0]), Y(last[1]));
    context.fillStyle = "rgba(0,0,0,.3)";
    context.filter = `blur(${M(0.025)}px)`;
    context.beginPath();
    context.arc(M(0.02), M(0.03), M(RADIUS * 1.02), 0, TAU);
    context.fill();
    context.filter = "none";
    context.rotate(-angle);
    const place = (picture: HTMLImageElement, across: number) => context.drawImage(picture, -across / 2, -across / 2, across, across);
    if (!riding || boarding > 0) place(pictures.robot, M(RADIUS * 2) * ROBOT_SCALE);
    if (riding) {
      context.globalAlpha = ease(1 - boarding / BOARDING);
      context.rotate(RIDER_TURN);
      place(pictures.rider, M(RADIUS * 2) * RIDER_SCALE);
    }
    context.restore();

    context.drawImage(top.canvas, ...full);
  }

  const summary = (): Summary => {
    // The open floor is a little over half of what the camera can see.
    const covered = coverage.reduce((sum, cell) => sum + cell, 0) / coverage.length;
    return { painted: hit.includes("paint") ? Math.round(clamp(covered / 0.55, 0, 1) * 100) : 0, hit };
  };

  return { step, draw, summary };
}

/** The robot picture is slightly larger than the robot, and the cat is larger than both. */
const ROBOT_SCALE = 1.255;
const RIDER_SCALE = 1.556;
/** The cat’s picture faces up, the robot’s faces right. */
const RIDER_TURN = Math.PI / 2;

/** One plain sentence about how it went. */
export function describe({ painted, hit }: Summary, marked: number) {
  const rider = hit.includes("cat");
  if (hit.length === 0) return "It avoided everything, including most of the floor.";
  if (painted) return rider ? `The floor is ${painted}% blue and the cat can drive now.` : `The floor is now clean, dry and ${painted}% blue.`;
  if (rider) return "It finished the whole room with the cat on board.";
  if (hit.includes("mug")) return "The floor has been mopped with coffee.";
  if (hit.includes("yarn")) return "It knows the way back now.";
  return marked > 5 ? "That went better than usual." : `It picked up ${hit.length} things you’ll want back.`;
}
