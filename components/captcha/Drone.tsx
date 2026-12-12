import { useEffect, useRef, type KeyboardEvent } from "react";
import { AIRSPACE_SIDE as SIDE, type Airspace } from "@/lib/captcha";
import Tick from "../Tick";

const column = (square: number) => (square - 1) % SIDE;
const row = (square: number) => Math.floor((square - 1) / SIDE);
const isNext = (a: number, b: number) => Math.abs(column(a) - column(b)) + Math.abs(row(a) - row(b)) === 1;

const keys: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

/** The squares the drone has really been in. Squares it bounced off are left out. */
export function flightPath({ start, avoid }: Airspace, picked: string[]) {
  return [start, ...picked.map(Number).filter((square) => !avoid[square])];
}

interface Props {
  airspace: Airspace;
  picked: string[];
  settled: boolean;
  onPick: (id: string, at: number) => void;
}

/** Fly one square at a time, by clicking a neighbouring square or with the arrow keys. */
export default function Drone({ airspace, picked, settled, onPick }: Props) {
  const path = flightPath(airspace, picked);
  const at = path[path.length - 1];
  const lastPick = Number(picked[picked.length - 1]);
  const bumped = Boolean(airspace.avoid[lastPick]);
  const drone = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!bumped || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const x = (column(lastPick) - column(at)) * 35;
    const y = (row(lastPick) - row(at)) * 35;
    drone.current?.animate([{ translate: "0 0" }, { translate: `${x}% ${y}%` }, { translate: "0 0" }], { duration: 260, easing: "ease-out" });
  }, [bumped, lastPick, at, picked.length]);

  const onKeyDown = (event: KeyboardEvent) => {
    const move = keys[event.key];
    if (!move) return;
    event.preventDefault();
    const x = column(at) + move[0];
    const y = row(at) + move[1];
    if (!settled && x >= 0 && x < SIDE && y >= 0 && y < SIDE) onPick(String(y * SIDE + x + 1), event.timeStamp);
  };

  return (
    <div
      className="captcha-stage airspace"
      style={{ backgroundImage: `url(/images/captcha/${airspace.id}.webp)` }}
      role="group"
      aria-label={airspace.alt}
      onKeyDown={onKeyDown}
    >
      {Array.from({ length: SIDE ** 2 }, (_, i) => {
        const square = i + 1;
        const what = square === at ? "the drone" : square === airspace.goal ? "the landing pad" : (airspace.avoid[square] ?? "clear");
        const open = !settled && isNext(at, square);
        return (
          <button
            key={square}
            type="button"
            className="airspace-square"
            data-open={open}
            data-bumped={picked.includes(String(square)) && Boolean(airspace.avoid[square])}
            aria-label={`Row ${row(square) + 1}, column ${column(square) + 1}: ${what}`}
            aria-disabled={!open}
            onClick={(event) => open && onPick(String(square), event.timeStamp)}
          />
        );
      })}
      <svg className="airspace-path" viewBox={`0 0 ${SIDE} ${SIDE}`} aria-hidden="true">
        <polyline points={path.map((square) => `${column(square) + 0.5},${row(square) + 0.5}`).join(" ")} />
      </svg>
      <span className="airspace-item airspace-pad" style={{ left: `${column(airspace.goal) * 20}%`, top: `${row(airspace.goal) * 20}%` }}>
        <Tick />
      </span>
      <span ref={drone} className="airspace-item airspace-drone" style={{ left: `${column(at) * 20}%`, top: `${row(at) * 20}%` }}>
        <svg viewBox="0 0 48 48" aria-hidden="true">
          <path d="m12 12 24 24M36 12 12 36" stroke="#0c0e13" strokeWidth="5" strokeLinecap="round" />
          {[[12, 12], [36, 12], [12, 36], [36, 36]].map(([cx, cy]) => (
            <circle key={`${cx}${cy}`} cx={cx} cy={cy} r="9" fill="#fff" fillOpacity=".8" stroke="#0c0e13" strokeWidth="2.5" />
          ))}
          <rect x="16" y="16" width="16" height="16" rx="2" fill="#d9a066" stroke="#0c0e13" strokeWidth="2.5" />
          <path d="M24 16v16" stroke="#0c0e13" strokeWidth="2" />
        </svg>
      </span>
    </div>
  );
}
