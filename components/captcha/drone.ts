import { SIZE, type Scene } from "./Screen";

/*
 * The drone delivers a parcel to whichever square was picked, as seen by its own downward camera.
 * Looking straight down, losing height is the same as zooming in, so one aerial photo covers the
 * descent. The same photo through the heat camera and the laser scanner covers the safety checks.
 */

interface Spot {
  id: string;
  /** Left, top and size of the close-up, as fractions of the aerial photo. */
  view?: [number, number, number];
  /** Where the parcel lands in the close-up, and how wide it is there. */
  parcel: [number, number, number];
  /** Which way round it lands. */
  turn?: number;
  /** What each sensor reports. All of it is true. */
  heat: string;
  laser: string;
  result: string;
}

const pool: Spot = { id: "pool", view: [.052, .05, .312], parcel: [.51, .605, .24], heat: "24C", laser: "FLAT", result: "Delivered to the deep end." };
const trampoline: Spot = { id: "trampoline", view: [.34, .35, .32], parcel: [.5, .5, .16], heat: "31C", laser: "FLAT", result: "Delivered next door, eventually." };
const washing: Spot = { id: "washing", view: [.766, .366, .195], parcel: [.435, .605, .18], heat: "22C", laser: "SOFT", result: "Delivered and tucked in." };
const lunch: Spot = { id: "lunch", view: [.097, .748, .246], parcel: [.51, .45, .115], heat: "65C", laser: "FLAT", result: "Delivered in time for lunch." };
const dog: Spot = { id: "dog", view: [.52, .78, .16], parcel: [.365, .385, .115], turn: -Math.PI / 2, heat: "38C", laser: "SOFT", result: "Delivered, and the dog signed for it." };
const barbecue: Spot = { id: "barbecue", view: [.788, .828, .149], parcel: [.505, .53, .26], heat: "260C", laser: "FLAT", result: "Delivered medium rare." };
const roof: Spot = { id: "roof", view: [.716, .044, .188], parcel: [.862, .33, .135], heat: "58C", laser: "FIRM", result: "Delivered with the other four." };
const lawn: Spot = { id: "lawn", parcel: [.52, .46, .52], heat: "19C", laser: "FLAT", result: "Delivered to the cat." };

/** One spot for each of the sixteen squares. */
const SPOTS = [
  pool, pool, lawn, roof,
  lawn, trampoline, trampoline, washing,
  lawn, trampoline, trampoline, washing,
  lunch, lunch, dog, barbecue,
];

const TOP = 25;
const LOW = 4;
const HEAT = 1.0;
const LASER = 1.5;
const CLOSE = 2.0;
const DROP = 2.2;
const LANDED = 2.75;
const CLIP = 2.4;
/** How far down the close-up of the roof the gutter is. */
const GUTTER = .755;
/** Height and time of each bounce on the trampoline. */
const BOUNCES = [[0, 0], [1.2, .42], [0, .84], [1.9, 1.35], [0, 1.86], [2.6, 2.42]];

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => t * t * (3 - 2 * t);

function bounce(seconds: number) {
  for (let i = 1; i < BOUNCES.length; i += 2) {
    const [peak, middle] = BOUNCES[i];
    const half = middle - BOUNCES[i - 1][1];
    if (seconds < middle + half) return peak * (1 - ((seconds - middle) / half) ** 2);
  }
  return 0;
}

export function deliver(picked: string[]): Scene {
  const square = Number(picked[0] ?? 1) - 1;
  const spot = SPOTS[square];
  // These two are moved by hand. Everything else has a clip.
  const bouncing = spot === trampoline;
  const sliding = spot === roof;
  const filmed = !bouncing && !sliding;
  const folder = `drone/${spot.id}`;
  const view = spot.view ?? [(square % 4) / 4 + .045, Math.floor(square / 4) / 4 + .045, .16];
  const clip = `${folder}.mp4`;
  const finish = LANDED + CLIP;

  return {
    pictures: ["drone/yard.webp", "drone/heat.webp", "drone/laser.webp", "drone/parcel.webp", `${folder}.webp`],
    clip: !filmed ? undefined : { file: clip, at: LANDED, seconds: CLIP, last: `${folder}-end.webp` },
    seconds: finish + .9,
    notice: { low: spot === dog, at: finish + .35, app: "Parcel tracking", title: "Your parcel has been delivered", text: "We left it in a safe place." },
    result: spot.result,
    label: `The view straight down from a delivery drone as it drops a parcel on the square you picked. ${spot.result}`,

    draw(context, show, write, seconds) {
      const close = seconds >= CLOSE;
      const parcel = show("drone/parcel.webp") as HTMLImageElement;
      // Holding still in the air is never quite still.
      const sway = seconds < LANDED || !filmed ? 1 : 0;
      const [dx, dy] = [Math.sin(seconds * 2.1) * 3 * sway, Math.cos(seconds * 1.7) * 3 * sway];

      const drop = (x: number, y: number, width: number, turn: number, height: number) => {
        const tall = width * (parcel.height / parcel.width);
        context.save();
        context.translate(x, y);
        context.rotate(turn);
        context.shadowColor = "rgb(0 0 0 / .4)";
        context.shadowBlur = 4 + height * 14;
        context.shadowOffsetX = 6 + height * 26;
        context.shadowOffsetY = 8 + height * 34;
        context.drawImage(parcel, -width / 2, -tall / 2, width, tall);
        context.restore();
      };

      if (!close) {
        const t = ease(clamp((seconds - .45) / (CLOSE - .45)));
        const size = 1 / (1 / view[2]) ** t;
        const [left, top] = [0, 1].map((i) => (view[i] * (1 - size)) / (1 - view[2]));
        const scale = SIZE / size;
        const sensor = seconds >= LASER ? "laser" : seconds >= HEAT ? "heat" : "yard";
        context.drawImage(show(`drone/${sensor}.webp`), -left * scale + dx, -top * scale + dy, scale + 6, scale + 6);

        // The square they picked, locked on.
        const [x, y, w] = [((square % 4) / 4 - left) * scale + dx + 6, (Math.floor(square / 4) / 4 - top) * scale + dy + 6, scale / 4 - 12];
        context.strokeStyle = "#fff";
        context.lineWidth = 3;
        const arm = w * .2;
        for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + w, 1, -1], [x + w, y + w, -1, -1]]) {
          context.beginPath();
          context.moveTo(cx + sx * arm, cy);
          context.lineTo(cx, cy);
          context.lineTo(cx, cy + sy * arm);
          context.stroke();
        }
      } else if (seconds < LANDED || !filmed) {
        context.drawImage(show(`${folder}.webp`), dx - 4, dy - 4, SIZE + 8, SIZE + 8);
        const [x, y, w] = spot.parcel.map((n) => n * SIZE);
        if (seconds < LANDED) {
          // It hangs right under the lens, then gets smaller all the way down.
          const fall = clamp((seconds - DROP) / (LANDED - DROP)) ** 2;
          const height = 1 - fall;
          const hung = SIZE * .62;
          const wide = 1 / ((1 / hung) + (1 / w - 1 / hung) * fall);
          drop(x + (SIZE * .5 - x) * height, y + (SIZE * .5 - y) * height, wide, (spot.turn ?? 0) + .12 * height, height);
        } else if (sliding) {
          // Down the roof, and into the gutter next to the others.
          const down = clamp((seconds - LANDED - .5) / 1.1) ** 2;
          drop(x + dx, y + (SIZE * GUTTER - y) * down + dy, w, 0, 0);
        } else {
          const since = seconds - LANDED;
          const height = bounce(since);
          const away = since / CLIP;
          drop(x + away ** 1.5 * SIZE * .72, y - away ** 1.5 * SIZE * .3, w * (1 + height * .42), since * 1.5, height * .6);
        }
      } else {
        context.drawImage(show(clip), 0, 0, SIZE, SIZE);
      }

      // The photo for the delivery notification.
      const flash = seconds - finish;
      if (flash >= 0 && flash < .3) {
        context.fillStyle = `rgb(255 255 255 / ${.85 * (1 - flash / .3)})`;
        context.fillRect(0, 0, SIZE, SIZE);
      }

      const metres = close ? LOW : TOP + (LOW - TOP) * ease(clamp((seconds - .45) / (CLOSE - .45)));
      write(`ALT ${metres.toFixed(1)}M`, 14, 12);
      if (seconds >= HEAT && seconds < LASER) write("THERMAL", -14, 12);
      else if (seconds >= LASER && !close) write("LIDAR", -14, 12);
      const line = seconds < HEAT ? "SPOT CHOSEN BY HUMAN"
        : seconds < LASER ? `TEMPERATURE ${spot.heat} OK`
        : seconds < DROP ? `SURFACE ${spot.laser} OK`
        : seconds < LANDED ? "RELEASE" : "PARCEL DELIVERED";
      write(line, 14, -12);
    },
  };
}
