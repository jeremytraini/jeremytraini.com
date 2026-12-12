import Image from "next/image";

export const SENSORS = [
  ["rgb", "RGB"],
  ["thermal", "Heat"],
  ["lidar", "LiDAR"],
  ["night", "Night"],
] as const;

export type Sensor = (typeof SENSORS)[number][0];

/** The drone hovering over the yard, seen through one of its cameras. */
export function Hover({ sensor }: { sensor: Sensor }) {
  return (
    <>
      <div className="hover">
        {SENSORS.map(([id]) => (
          <Image
            key={id}
            src={`/images/captcha/drone/${id}.webp`}
            alt=""
            width={900}
            height={900}
            unoptimized
            loading="eager"
            fetchPriority={id === "rgb" ? "high" : "low"}
            data-on={sensor === id}
          />
        ))}
      </div>
      <p className="feed-tag"><i /> ALT 25.0 m &nbsp;BAT 41%</p>
    </>
  );
}

export function SensorSwitch({ sensor, onChange }: { sensor: Sensor; onChange: (sensor: Sensor) => void }) {
  return (
    <div className="sensors" role="group" aria-label="Camera">
      {SENSORS.map(([id, name]) => (
        <button key={id} type="button" aria-pressed={sensor === id} onClick={() => onChange(id)}>{name}</button>
      ))}
    </div>
  );
}
