import { SIZE } from "./Screen";

/* The text and boxes these cameras really put on their footage: small, plain and white. */

/** Left, top, right and bottom, as percentages of the picture. */
export type Box = [number, number, number, number];

const FONT = "Arial, Helvetica, sans-serif";
const GREEN = "#39ff6a";

/** Small white text with a dark edge. Negative positions count from the right and the bottom. */
export function stamp(context: CanvasRenderingContext2D, text: string, x: number, y: number, size = 17) {
  context.save();
  context.font = `${size}px ${FONT}`;
  context.textAlign = x < 0 ? "right" : "left";
  context.textBaseline = y < 0 ? "bottom" : "top";
  context.lineJoin = "round";
  context.lineWidth = 3;
  context.strokeStyle = "rgb(0 0 0 / .55)";
  context.fillStyle = "#fff";
  const at: [number, number] = [x < 0 ? SIZE + x : x, y < 0 ? SIZE + y : y];
  context.strokeText(text, ...at);
  context.fillText(text, ...at);
  context.restore();
}

/** A box around something the computer thinks it has found. */
export function detect(context: CanvasRenderingContext2D, [left, top, right, bottom]: Box, label: string) {
  const [x, y, width, height] = [left, top, right - left, bottom - top].map((n) => (n / 100) * SIZE);
  context.save();
  context.strokeStyle = context.fillStyle = GREEN;
  context.lineWidth = 2.5;
  context.strokeRect(x, y, width, height);
  context.font = `bold 15px ${FONT}`;
  context.textBaseline = "middle";
  const wide = context.measureText(label).width + 10;
  const start = Math.min(x - 1, SIZE - wide);
  const above = y > 22 ? y - 20 : y;
  context.fillRect(start, above, wide, 20);
  context.fillStyle = "#04140a";
  context.fillText(label, start + 5, above + 11);
  context.restore();
}

/** The whole of one of the sixteen squares, for when there is nothing in it to put a box around. */
export function squareBox(square: string): Box {
  const i = Number(square) - 1;
  const [left, top] = [(i % 4) * 25, Math.floor(i / 4) * 25];
  return [left + 1.5, top + 1.5, left + 23.5, top + 23.5];
}

/** "1 cat", "1 cat and 1 sofa", "1 cat, 1 sofa and 1 mug". */
export const list = (names: string[]) =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

const two = (n: number) => String(n).padStart(2, "0");

/** Today’s date with a made-up time, the way a camera writes it. */
export function clock(hours: number, minutes: number, seconds = 0) {
  const today = new Date();
  return `${two(today.getDate())}/${two(today.getMonth() + 1)}/${today.getFullYear()} ${two(hours)}:${two(minutes)}:${two(Math.floor(seconds))}`;
}
