import Image from "next/image";
import Tick from "../Tick";

export interface Tile {
  id: string;
  alt: string;
  /** null: a matter of opinion, or close enough either way. */
  match: boolean | null;
}

interface Props {
  tiles: Tile[];
  /** Set when the tiles are squares of one photo. */
  sceneId?: string;
  picked: string[];
  onPick: (id: string, at: number) => void;
}

export default function PictureGrid({ tiles, sceneId, picked, onPick }: Props) {
  return (
    <ul className="captcha-stage captcha-grid" data-size={tiles.length}>
      {tiles.map((tile, i) => (
        <li key={tile.id}>
          <button
            type="button"
            className="tile"
            aria-label={tile.alt}
            aria-pressed={picked.includes(tile.id)}
            onClick={(event) => onPick(tile.id, event.timeStamp)}
          >
            {sceneId ? (
              <span
                className="tile-art tile-slice"
                style={{
                  backgroundImage: `url(/images/captcha/${sceneId}.webp)`,
                  backgroundPosition: `${((i % 4) * 100) / 3}% ${(Math.floor(i / 4) * 100) / 3}%`,
                }}
              />
            ) : (
              <span className="tile-art">
                <Image src={`/images/captcha/${tile.id}.webp`} alt="" width={320} height={320} unoptimized loading="eager" />
              </span>
            )}
            <Tick />
          </button>
        </li>
      ))}
    </ul>
  );
}
