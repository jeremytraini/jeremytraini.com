"use client";

import { useEffect, useRef, useState } from "react";

export interface LiveProps {
  picked: string[];
  /** Skips the motion and shows how it ends. */
  still: boolean;
  /** Reports the one-line result once the story is over. */
  onEnd: (result: string) => void;
}

/** Counts through a list of moments, each given as seconds from the start. */
export function useMoments(moments: readonly number[], still: boolean) {
  const [moment, setMoment] = useState(still ? moments.length : 0);
  const list = useRef(moments);

  useEffect(() => {
    if (still) return;
    const timers = list.current.map((seconds, i) => setTimeout(() => setMoment(i + 1), seconds * 1000));
    return () => timers.forEach(clearTimeout);
  }, [still]);

  return moment;
}

export function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}
