"use client";

import { useEffect, useRef, useState } from "react";
import { loadImage } from "./shared";

/*
 * Plays a scene the way a camera would have recorded it. Every frame, including the text on top, is
 * drawn at the camera's own resolution and then squeezed through a JPEG, so the text picks up the
 * same compression as the picture behind it.
 */

export const SIZE = 640;
const FRAME = 1000 / 20;
const QUALITY = 0.68;
const LETTERS = " !%+-./0123456789:ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const LETTER_WIDTH = 12;
const LETTER_HEIGHT = 16;
const LETTER_SCALE = 1.45;
const PATIENCE = 6000;
const FOLDER = "/images/captcha/";

type Source = HTMLImageElement | HTMLVideoElement;
/** Looks up a loaded file. A clip that has ended, or can’t be played, gives its last frame. */
export type Show = (file: string) => Source;
export type Write = (text: string, x: number, y: number) => void;

export interface Scene {
  pictures: string[];
  /** A clip that plays once, starting this many seconds in. `last` stands in for it when it can't be played. */
  clip?: { file: string; at: number; seconds: number; last: string };
  seconds: number;
  draw: (context: CanvasRenderingContext2D, show: Show, write: Write, seconds: number) => void;
  /** The phone notification that follows, at the bottom if it would cover something. */
  notice: { low?: boolean; at: number; app: string; title: string; text: string };
  result: string;
  label: string;
}

const loadVideo = (src: string) =>
  new Promise<HTMLVideoElement>((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.onloadeddata = () => resolve(video);
    video.onerror = reject;
    // Some phones won't load a video in low power mode. The scene then shows its last frame.
    setTimeout(reject, PATIENCE);
    video.src = src;
    video.load();
  });

const cache = new Map<string, Promise<Source>>();

function load(name: string): Promise<Source> {
  const src = FOLDER + name;
  let source = cache.get(src);
  if (!source) {
    source = src.endsWith(".mp4") ? loadVideo(src) : loadImage(src);
    source.catch(() => cache.delete(src));
    cache.set(src, source);
  }
  return source;
}

const filesOf = ({ pictures, clip }: Scene) => ["osd.png", ...pictures, ...(clip ? [clip.last, clip.file] : [])];

/** Starts downloading a scene before it is needed. */
export function preload(scene: Scene) {
  filesOf(scene).forEach((file) => load(file).catch(() => {}));
}

function makeNoise() {
  const noise = document.createElement("canvas");
  noise.width = noise.height = SIZE * 1.25;
  const context = noise.getContext("2d")!;
  const pixels = context.createImageData(noise.width, noise.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const light = Math.random() < 0.5 ? 0 : 255;
    pixels.data.set([light, light, light, Math.random() * 12], i);
  }
  context.putImageData(pixels, 0, 0);
  return noise;
}

export default function Screen({ scene, still, onEnd }: { scene: Scene; still: boolean; onEnd: (result: string, picture?: string) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const done = useRef(onEnd);
  const [noticed, setNoticed] = useState(still);

  useEffect(() => {
    const screen = canvas.current?.getContext("2d");
    if (!screen) return;
    const sensor = document.createElement("canvas");
    sensor.width = sensor.height = SIZE;
    const context = sensor.getContext("2d")!;
    const noise = makeNoise();
    let stopped = false;
    let timer = 0;

    const play = async () => {
      const { clip } = scene;
      const files = filesOf(scene);
      const loaded = new Map<string, Source>();
      await Promise.all(files.map(async (file) => {
        // Only the clip can be missed, because its last frame is also a picture.
        const source = await (file === clip?.file ? load(file).catch(() => null) : load(file));
        if (source) loaded.set(file, source);
      }));
      if (stopped) return;

      const video = [...loaded.values()].find((source) => source instanceof HTMLVideoElement);
      if (video) {
        video.pause();
        video.currentTime = 0;
      }
      const letters = loaded.get("osd.png")!;
      const width = LETTER_WIDTH * LETTER_SCALE;
      const height = LETTER_HEIGHT * LETTER_SCALE;
      const write: Write = (text, x, y) => {
        const left = x < 0 ? SIZE + x - text.length * width : x;
        const top = y < 0 ? SIZE + y - height : y;
        [...text.toUpperCase()].forEach((letter, i) => {
          const at = Math.max(0, LETTERS.indexOf(letter)) * LETTER_WIDTH;
          context.drawImage(letters, at, 0, LETTER_WIDTH, LETTER_HEIGHT, left + i * width, top, width, height);
        });
      };

      const start = performance.now();
      let playing = false;
      let failed = !video;
      let told = false;

      const tick = async () => {
        if (stopped) return;
        const seconds = still ? scene.seconds : Math.min(scene.seconds, (performance.now() - start) / 1000);
        if (clip && video && !playing && !still && seconds >= clip.at) {
          playing = true;
          video.play().catch(() => { failed = true; });
        }
        const show: Show = (file) => {
          const ended = still || failed || seconds >= (clip ? clip.at + clip.seconds : 0);
          return loaded.get(file === clip?.file && ended ? clip.last : file)!;
        };
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.globalAlpha = 1;
        scene.draw(context, show, write, seconds);
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.globalAlpha = 1;
        context.drawImage(noise, -Math.random() * SIZE * 0.25, -Math.random() * SIZE * 0.25);

        const photo = await new Promise<Blob | null>((resolve) => sensor.toBlob(resolve, "image/jpeg", QUALITY));
        const frame = photo && (await createImageBitmap(photo).catch(() => null));
        if (stopped) return;
        screen.drawImage(frame ?? sensor, 0, 0);
        frame?.close();

        if (seconds >= scene.notice.at && !told) {
          told = true;
          setNoticed(true);
        }
        if (seconds >= scene.seconds) {
          done.current(scene.result, sensor.toDataURL("image/jpeg", 0.7));
          return;
        }
        timer = window.setTimeout(tick, Math.max(0, FRAME - ((performance.now() - start) % FRAME)));
      };
      tick();
    };

    // Whatever goes wrong with the pictures, the visitor still gets the ending.
    play().catch(() => {
      if (stopped) return;
      setNoticed(true);
      done.current(scene.result);
    });
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [scene, still]);

  return (
    <div className="feed screen" role="img" aria-label={scene.label}>
      <canvas ref={canvas} width={SIZE} height={SIZE} />
      {noticed && (
        <div className="notice" data-low={scene.notice.low}>
          <p><span>{scene.notice.app}</span> <span>now</span></p>
          <strong>{scene.notice.title}</strong>
          <p>{scene.notice.text}</p>
        </div>
      )}
    </div>
  );
}
