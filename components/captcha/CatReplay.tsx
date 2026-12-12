"use client";

import { useEffect, useRef, useState } from "react";
import { useMoments, type LiveProps } from "./shared";

/*
 * A video review of the one square with a single hair in it. The footage runs backwards to the
 * moment in question, zooms in on the grid line, and measures how far over it the hair is.
 */

/** Seconds: zoom in, grid line, hair line, referee, decision, result. */
const MOMENTS = [1.1, 2.0, 2.9, 4.9, 7.2, 7.9] as const;
const DISPUTED = "13";

export default function CatReplay({ picked, still, onEnd }: LiveProps) {
  const moment = useMoments(MOMENTS, still);
  const tape = useRef<HTMLVideoElement>(null);
  const referee = useRef<HTMLVideoElement>(null);
  const [frame, setFrame] = useState(0);
  const finished = useRef(false);

  // Wind the tape back in jumps, the way the review does.
  useEffect(() => {
    const video = tape.current;
    if (!video) return;
    video.pause();
    const steps = still ? [0] : [0.62, 0.55, 0.47, 0.51, 0.38, 0.28, 0.18, 0.22, 0.1, 0.04, 0];
    const timers = steps.map((seconds, i) =>
      setTimeout(() => {
        video.currentTime = seconds;
        setFrame(Math.round(seconds * 24));
      }, i * 95),
    );
    return () => timers.forEach(clearTimeout);
  }, [still]);

  useEffect(() => {
    if (moment === 4) referee.current?.play().catch(() => {});
    if (moment < MOMENTS.length || finished.current) return;
    finished.current = true;
    onEnd(picked.includes(DISPUTED) ? "Decision stands: square\u00a013 has cat in it." : "Overturned: square\u00a013 has cat in it.");
  }, [moment, picked, onEnd]);

  return (
    <div
      className="feed var"
      data-moment={moment}
      role="img"
      aria-label="A slow-motion replay zooms in on one cat hair that is just over the line into the next square. A football referee signals a video review. The decision: cat."
    >
      <div className="var-picture">
        <video ref={tape} src="/images/captcha/hair/cat.mp4" poster="/images/captcha/hair/cat.webp" muted playsInline preload="auto" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/captcha/hair/hair.webp" alt="" />
        <span className="var-grid" />
        <span className="var-square" />
      </div>
      <span className="var-line var-line-grid" />
      <span className="var-line var-line-hair" />
      <span className="var-gap" />
      <video ref={referee} className="var-referee" src="/images/captcha/hair/referee.mp4" muted playsInline preload="auto" />
      <p className="var-score">
        <b>CAT</b> {picked.length}<i /> {16 - picked.length} <b>SOFA</b> <span>90+4</span>
      </p>
      <p className="var-check">
        <b>VAR</b> <span>{moment < 5 ? "Checking possible cat" : "Check complete"}</span>
      </p>
      <p className="var-frame">FR {String(1204 + frame).padStart(5, "0")}</p>
      <p className="var-decision">
        <span>Decision</span>
        <strong>Cat</strong>
        <span>by one hair</span>
      </p>
    </div>
  );
}
