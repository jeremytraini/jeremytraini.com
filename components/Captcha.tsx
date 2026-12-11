"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { Bus, HarbourBridge, TrafficLight } from "./Decoys";
import Tick from "./Tick";

export interface BuiltTile {
  id: string;
  title: string;
  imageUrl: string;
  url: string;
  position: string;
}

interface Tile {
  id: string;
  label: string;
  art: ReactNode;
  url?: string;
  /** What the captcha says when someone picks a square Jeremy did not build. */
  objection?: string;
}

const TILE_SIZES = "(max-width: 480px) 60vw, 280px";

const decoys: Tile[] = [
  {
    id: "bridge",
    label: "Sydney Harbour Bridge",
    art: <HarbourBridge />,
    objection: "The Harbour Bridge was a bit before my time.",
  },
  {
    id: "jeremy",
    label: "Jeremy",
    art: <Image src="/images/me.jpg" alt="" fill sizes="140px" />,
    objection: "Flattering, but my parents built that one.",
  },
  {
    id: "lights",
    label: "Traffic light",
    art: <TrafficLight />,
    objection: "Not my traffic light. Every captcha has to have one.",
  },
  {
    id: "bus",
    label: "Bus",
    art: <Bus />,
    objection: "The bus belongs to Transport for NSW.",
  },
];

function shuffle<T>(items: T[]) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

/** Built squares on the even positions, decoys on the odd ones, so the first render is stable. */
function arrange(built: BuiltTile[]): Tile[] {
  const tiles = built.map((tile) => ({
    id: tile.id,
    label: tile.title,
    url: tile.url,
    art: (
      <Image
        src={tile.imageUrl}
        alt=""
        fill
        sizes={TILE_SIZES}
        loading="eager"
        style={{ objectPosition: tile.position }}
      />
    ),
  }));
  return tiles.flatMap((tile, i) => (decoys[i] ? [tile, decoys[i]] : [tile]));
}

export default function Captcha({ built }: { built: BuiltTile[] }) {
  const [tiles, setTiles] = useState(() => arrange(built));
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [passed, setPassed] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);

  const toggle = (id: string) => {
    setMessage("");
    setPicked((current) =>
      current.includes(id) ? current.filter((other) => other !== id) : [...current, id]
    );
  };

  const reset = () => {
    setTiles((current) => shuffle(current));
    setPicked([]);
    setMessage("");
    setPassed(false);
  };

  const verify = () => {
    const wrong = tiles.find((tile) => tile.objection && picked.includes(tile.id));
    const missing = tiles.filter((tile) => tile.url && !picked.includes(tile.id)).length;
    const success = !wrong && missing === 0;

    trackEvent("captcha_verify", {
      source: "home_hero",
      result: success ? "passed" : "failed",
      picked_count: picked.length,
    });

    if (success) {
      setPassed(true);
      setMessage("");
      titleRef.current?.focus({ preventScroll: true });
    } else if (wrong?.objection) {
      setMessage(wrong.objection);
    } else if (picked.length === 0) {
      setMessage("Pick a few squares first.");
    } else {
      setMessage(missing === 1 ? "So close. There’s one more." : `Good start. There are ${missing} more.`);
    }
  };

  return (
    <section className="captcha" aria-labelledby="captcha-title">
      <div className="captcha-prompt">
        <p>{passed ? "Verified human" : "Select all squares with"}</p>
        <h2 id="captcha-title" ref={titleRef} tabIndex={-1}>
          {passed ? "Nice work" : "things Jeremy built"}
        </h2>
        <p>{passed ? "Pick a square to see the project." : "Stuck? Skip it, nobody’s checking."}</p>
      </div>

      <ul className="captcha-grid">
        {tiles.map((tile) => {
          const isPicked = picked.includes(tile.id);

          return (
            <li key={tile.id}>
              {passed && tile.url ? (
                <Link
                  href={tile.url}
                  className="tile"
                  aria-label={`See ${tile.label}`}
                  data-analytics-click="project_open"
                  data-analytics-props={JSON.stringify({
                    project_id: tile.id,
                    project_title: tile.label,
                    source: "home_captcha",
                  })}
                >
                  <span className="tile-art">{tile.art}</span>
                </Link>
              ) : (
                <button
                  type="button"
                  className="tile"
                  aria-label={tile.label}
                  aria-pressed={isPicked}
                  disabled={passed}
                  onClick={() => toggle(tile.id)}
                >
                  <span className="tile-art">{tile.art}</span>
                  <Tick />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      <p className="captcha-message" role="status">{message}</p>

      <div className="captcha-actions">
        <button type="button" className="captcha-reset" onClick={reset} aria-label="Shuffle and start again">
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.5 3v5h-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        {passed ? (
          <a href="#work" className="captcha-verify">See all the work</a>
        ) : (
          <>
            <a href="#work" className="captcha-skip">Skip</a>
            <button type="button" className="captcha-verify" onClick={verify}>Verify</button>
          </>
        )}
      </div>
    </section>
  );
}
