import { bands, rings, lines } from './mark'

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <svg
      viewBox="-180 -180 360 360"
      className="worldMark"
      width="42"
      height="42"
      aria-hidden="true"
      fill="none"
    >
      <g stroke="currentColor" strokeWidth={small ? 5.5 : 2.65} strokeLinejoin="round">
        {rings.map((r) => (
          <circle key={r} r={r} />
        ))}
        <path d={lines} opacity={small ? 0.73 : 0.89} />
      </g>
      {bands.map((row, i) => (
        <g className={'band band' + i} key={i}>
          {row.map(({ x, y, color, radius }) => (
            <circle key={color} cx={x} cy={y} r={radius + (small ? 4 : 0)} fill={color} />
          ))}
        </g>
      ))}
    </svg>
  )
}
