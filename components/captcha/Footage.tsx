"use client";

import { useEffect, useRef } from "react";
import { loadImage, type LiveProps } from "./shared";
import type { Shot, Story } from "./stories";

/*
 * Plays a story the way a cheap security camera would have recorded it. Every frame, including the
 * text on top, is drawn at the camera's own low resolution and then squeezed through a low-quality
 * JPEG, so the clock picks up the same smudges as the picture behind it.
 */

const SIZE = 400;
const FRAME = 1000 / 12;
const LETTERS = " !%+-./0123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LETTER_WIDTH = 12;
const LETTER_HEIGHT = 16;
const PATIENCE = 6000;
const FOLDER = "/images/captcha/";

type Source = HTMLImageElement | HTMLVideoElement;

const loadVideo = (src: string) =>
  new Promise<HTMLVideoElement>((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => resolve(video);
    video.onerror = reject;
    // Some phones won't load a video in low power mode. The story then skips to its ending.
    setTimeout(reject, PATIENCE);
    video.src = src;
    video.load();
  });

const cache = new Map<string, Promise<Source>>();

export function load(name: string): Promise<Source> {
  const src = FOLDER + name;
  let source = cache.get(src);
  if (!source) {
    source = src.endsWith(".mp4") ? loadVideo(src) : loadImage(src);
    source.catch(() => cache.delete(src));
    cache.set(src, source);
  }
  return source;
}

const files = (shot: Shot) => [shot.file, ...(shot.layers ?? [])];

/** Starts downloading a story before it is needed. */
export function preload({ shots }: Story) {
  ["osd.png", ...shots.flatMap(files)].forEach((file) => load(file).catch(() => {}));
}

function write(context: CanvasRenderingContext2D, letters: Source, text: string, x: number, y: number) {
  const words = text.toUpperCase();
  const left = x < 0 ? SIZE + x - words.length * LETTER_WIDTH : x;
  const top = y < 0 ? SIZE + y - LETTER_HEIGHT : y;
  for (let i = 0; i < words.length; i += 1) {
    const at = Math.max(0, LETTERS.indexOf(words[i])) * LETTER_WIDTH;
    context.drawImage(letters, at, 0, LETTER_WIDTH, LETTER_HEIGHT, left + i * LETTER_WIDTH, top, LETTER_WIDTH, LETTER_HEIGHT);
  }
}

const two = (n: number) => String(n).padStart(2, "0");

function makeNoise() {
  const noise = document.createElement("canvas");
  noise.width = noise.height = SIZE * 1.5;
  const context = noise.getContext("2d")!;
  const pixels = context.createImageData(noise.width, noise.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const light = Math.random() < 0.5 ? 0 : 255;
    pixels.data.set([light, light, light, Math.random() * 17], i);
  }
  context.putImageData(pixels, 0, 0);
  return noise;
}

export default function Footage({ story, still, onEnd }: Omit<LiveProps, "picked"> & { story: Story }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(onEnd);

  useEffect(() => {
    const screen = canvas.current?.getContext("2d");
    if (!screen) return;
    const sensor = document.createElement("canvas");
    sensor.width = sensor.height = SIZE;
    const context = sensor.getContext("2d")!;
    const noise = makeNoise();
    const { at, shots, result } = story;
    let stopped = false;
    let timer = 0;

    const show = async () => {
      const photo = await new Promise<Blob | null>((resolve) => sensor.toBlob(resolve, "image/jpeg", 0.42));
      const frame = photo && (await createImageBitmap(photo).catch(() => null));
      if (!stopped) screen.drawImage(frame ?? sensor, 0, 0);
      frame?.close();
    };

    const draw = (shot: Shot, sources: Source[], letters: Source, seconds: number, clock: number) => {
      for (const source of sources) context.drawImage(source, 0, 0, SIZE, SIZE);
      if (shot.dusk) {
        context.globalCompositeOperation = "multiply";
        context.fillStyle = "#8089a6";
        context.fillRect(0, 0, SIZE, SIZE);
        context.globalCompositeOperation = "source-over";
      }
      context.drawImage(noise, -Math.random() * SIZE * 0.5, -Math.random() * SIZE * 0.5);

      const now = new Date(clock);
      const date = `${two(now.getDate())}-${two(now.getMonth() + 1)}-${now.getFullYear()}`;
      const time = `${two(now.getHours())}:${two(now.getMinutes())}:${two(now.getSeconds())}`;
      write(context, letters, shot.camera, 8, 6);
      write(context, letters, `${date} ${time}`, 8, -6);
      if (shot.reading) write(context, letters, shot.reading(seconds), -8, 6);
    };

    const play = async () => {
      const letters = await load("osd.png");
      const [hours, minutes] = at.split(":").map(Number);
      let clock = new Date().setHours(hours, minutes, 4);

      for (const [i, shot] of shots.entries()) {
        const last = i === shots.length - 1;
        clock += (shot.later ?? 0) * 60_000;
        if (still && !last) continue;

        const sources = await Promise.all(files(shot).map(load));
        if (stopped) return;
        const video = sources[0] instanceof HTMLVideoElement ? sources[0] : null;
        if (video) {
          const parked = still || shot.hold;
          video.pause();
          video.currentTime = parked ? Math.max(0, video.duration - 0.05) : 0;
          if (parked) await new Promise((resolve) => { video.onseeked = resolve; setTimeout(resolve, 800); });
          else await video.play().catch(() => {});
        }

        const start = performance.now();
        const length = shot.seconds ?? (video ? video.duration : 1);
        let told = false;
        await new Promise<void>((resolve) => {
          const tick = async () => {
            if (stopped) return;
            const seconds = still ? length : (performance.now() - start) / 1000;
            draw(shot, sources, letters, seconds, clock + (still ? 0 : seconds * 1000));
            await show();
            if (stopped) return;
            if (seconds >= length) {
              if (!last) return resolve();
              // The camera keeps running on the last shot, so the clock does too.
              if (!told) done.current(result);
              told = true;
              if (still) return;
            }
            timer = window.setTimeout(tick, Math.max(0, FRAME - ((performance.now() - start) % FRAME)));
          };
          tick();
        });
        clock += length * 1000;
      }
    };

    // Whatever goes wrong with the pictures, the visitor still gets the ending.
    play().catch(() => !stopped && done.current(result));
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [story, still]);

  return (
    <div className="feed footage" role="img" aria-label={story.result}>
      <canvas ref={canvas} width={SIZE} height={SIZE} />
    </div>
  );
}
