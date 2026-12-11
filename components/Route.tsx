import Image from "next/image";
import type { Experience } from "@/lib/experiences";

function Stop({ stop, isLast = false }: { stop: Experience; isLast?: boolean }) {
  return (
    <li className={isLast ? "stop stop-last" : "stop"}>
      <a
        href={stop.website}
        target="_blank"
        rel="noopener"
        data-analytics-click="timeline_click"
        data-analytics-props={JSON.stringify({
          source: "timeline",
          destination_label: stop.name,
          destination_url: stop.website,
        })}
      >
        <span className="stop-logo">
          <Image src={stop.logo} alt="" fill sizes="140px" />
        </span>
        <span className="stop-text">
          <span className="stop-when">{stop.duration}</span>
          <strong>{stop.name}</strong>
          <span>{stop.role}</span>
        </span>
      </a>
    </li>
  );
}

/** One line that snakes across the page: a row of three stops, a U-turn, then the rest. */
export default function Route({ stops }: { stops: Experience[] }) {
  return (
    <div className="route">
      <ol className="route-row route-top">
        {stops.slice(0, 3).map((stop) => (
          <Stop key={stop.name + stop.role} stop={stop} />
        ))}
      </ol>
      <div className="route-turn" aria-hidden="true" />
      <ol className="route-row route-bottom" start={4}>
        {stops.slice(3).map((stop, i, rest) => (
          <Stop key={stop.name + stop.role} stop={stop} isLast={i === rest.length - 1} />
        ))}
      </ol>
    </div>
  );
}
