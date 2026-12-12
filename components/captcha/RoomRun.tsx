"use client";

import { useEffect, useRef, useState } from "react";
import boxes from "@/data/captcha-room.json";
import { loadImage, type LiveProps } from "./shared";
import { createRun, describe, type Patch, type Thing } from "./vacuum";

const PICTURES = "/images/captcha/room/";
const patches = boxes as unknown as Record<string, Patch["box"]>;
const FRAME = 1 / 60;

async function loadPictures() {
  const names = Object.keys(patches);
  const [floor, furniture, robot, rider, ...things] = await Promise.all(
    ["top", "furniture", "robot", "rider", ...names.map((name) => `thing-${name}`)].map((name) => loadImage(`${PICTURES}${name}.webp`)),
  );
  return {
    floor, furniture, robot, rider,
    things: Object.fromEntries(names.map((name, i) => [name, { image: things[i], box: patches[name] }])),
  };
}

/** The vacuum sets off and drives into everything the visitor didn’t mark. */
export default function RoomRun({ picked, still, onEnd }: LiveProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [lines, setLines] = useState(["Cleaning started"]);
  const done = useRef(onEnd);

  useEffect(() => {
    let request = 0;
    let stopped = false;

    loadPictures().then((pictures) => {
      const canvas = canvasRef.current;
      const context = canvas?.getContext("2d");
      if (stopped || !canvas || !context) return;
      const marked = new Set(picked as Thing[]);
      const run = createRun(pictures, marked, (line) => setLines((before) => [...before.slice(-2), line]));
      const finish = () => done.current(describe(run.summary(), marked.size));

      if (still) {
        while (run.step(FRAME));
        run.draw(context, canvas.width);
        finish();
        return;
      }
      let before = 0;
      let owed = 0;
      const tick = (now: number) => {
        owed += Math.min(0.1, (now - (before || now)) / 1000);
        before = now;
        let going = true;
        while (owed >= FRAME && going) {
          going = run.step(FRAME);
          owed -= FRAME;
        }
        run.draw(context, canvas.width);
        if (going) request = requestAnimationFrame(tick);
        else finish();
      };
      request = requestAnimationFrame(tick);
    }, () => done.current("The camera has lost its connection."));

    return () => {
      stopped = true;
      cancelAnimationFrame(request);
    };
  }, [picked, still]);

  return (
    <div className="feed room" role="img" aria-label="The same room from a ceiling camera. The robot vacuum sets off, drives around everything you marked and into everything you didn’t.">
      <canvas ref={canvasRef} width={900} height={900} />
      <p className="feed-tag"><i /> CEILING</p>
      <ul className="feed-log">
        {lines.map((line) => <li key={line}>{line}</li>)}
      </ul>
    </div>
  );
}
