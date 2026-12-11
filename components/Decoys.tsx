/* The squares in the captcha that Jeremy did not build. Light comes from the top left. */

export function HarbourBridge() {
  const hangers = [52, 68, 84, 100, 116, 132, 148];
  const arch = (x: number) => 62 + ((x - 100) / 78) ** 2 * 62;

  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#ffb58a" />
      <rect width="200" height="84" fill="#ffd2a8" />
      <circle cx="146" cy="60" r="20" fill="#fff3d6" />
      <path d="M0 128h14v-18h12v10h14v-22h10v30h150v-20h-12v-12h-12v16h-14v16H0z" fill="#e88d74" />
      <rect y="136" width="200" height="64" fill="#1f5f9e" />
      <path d="M0 150h60v5H0zM84 162h86v5H84zM20 178h74v5H20zM130 184h70v5h-70z" fill="#4d8cc9" />
      <path d="M22 124Q100 0 178 124" fill="none" stroke="#33404f" strokeWidth="7" />
      <path d="M22 124Q100 26 178 124" fill="none" stroke="#33404f" strokeWidth="5" />
      {hangers.map((x) => (
        <path key={x} d={`M${x} ${arch(x) + 8}V124`} stroke="#33404f" strokeWidth="3" />
      ))}
      <path d="M0 120h200v9H0z" fill="#202a36" />
      <path d="M12 92h18v62H12zM170 92h18v62h-18z" fill="#e8d3b4" />
      <path d="M24 92h6v62h-6zM182 92h6v62h-6z" fill="#b99c79" />
    </svg>
  );
}

export function TrafficLight() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#8fd0f5" />
      <path d="M0 148q34-34 68-12 30-40 72-8 34-18 60 10v62H0z" fill="#4f9a5f" />
      <path d="M0 176h200v24H0z" fill="#4a4f57" />
      <rect x="93" y="136" width="14" height="64" fill="#6c727b" />
      <rect x="101" y="136" width="6" height="64" fill="#4a4f57" />
      <rect x="64" y="14" width="72" height="140" rx="14" fill="#f5c518" />
      <rect x="72" y="22" width="56" height="124" rx="9" fill="#23272e" />
      {[
        { y: 46, fill: "#ff4b3e" },
        { y: 84, fill: "#5c4a1a" },
        { y: 122, fill: "#1c4a30" },
      ].map(({ y, fill }) => (
        <g key={y}>
          <circle cx="100" cy={y} r="15" fill={fill} />
          <path d={`M82 ${y - 6}a18 18 0 0 1 36 0`} fill="none" stroke="#0e1116" strokeWidth="6" />
        </g>
      ))}
      <circle cx="95" cy="43" r="4" fill="#ffb3ac" />
    </svg>
  );
}

export function Bus() {
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <rect width="200" height="200" fill="#cfe3ea" />
      <path d="M0 40h36v96H0zM44 62h40v74H44zM150 30h50v106h-50z" fill="#a9c6d1" />
      <path d="M0 136h200v64H0z" fill="#585e68" />
      <path d="M0 168h34v7H0zM66 168h56v7H66zM154 168h46v7h-46z" fill="#f4f4f4" />
      <path d="M22 60h168v90H30q-8 0-8-8z" fill="#f2f5f7" />
      <path d="M22 112h168v38H30q-8 0-8-8z" fill="#00a3d9" />
      <path d="M22 138h168v12H30q-8 0-8-8z" fill="#0079a8" />
      <path d="M22 70h22v40H22zM50 70h34v32H50zM90 70h34v32H90zM130 70h22v62h-22zM158 70h32v32h-32z" fill="#25333f" />
      <path d="M50 70h16l-16 22zM90 70h16l-16 22z" fill="#46596a" />
      <path d="M20 122h9v9h-9z" fill="#ffe08a" />
      {[62, 168].map((x) => (
        <g key={x}>
          <circle cx={x} cy="150" r="17" fill="#15181d" />
          <circle cx={x} cy="150" r="7" fill="#aeb6bf" />
        </g>
      ))}
    </svg>
  );
}
