import { memo } from 'react'

// The active key changes the number of petals and their optical interference.
export const Mandala = memo(function Mandala({ index }: { index: number }) {
  const petals = [8, 10, 6, 12, 9, 16, 7, 14][index]
  const tint = ['#d4b1ff', '#77eae4', '#9cbaff', '#f6da94', '#e998ef', '#ff9a75', '#93eda8', '#9cdfff'][
    index
  ]
  return (
    <svg className="sMandala" viewBox="-200 -200 400 400" aria-hidden="true" fill="none">
      <defs>
        <radialGradient id="sHalo">
          <stop stopColor="#fff6dc" />
          <stop offset=".08" stopColor="#ffcd9c" />
          <stop offset=".24" stopColor={tint} stopOpacity=".45" />
          <stop offset="1" stopColor={tint} stopOpacity="0" />
        </radialGradient>
        <linearGradient id="sPetal" x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="#ffdfb6" />
          <stop offset=".48" stopColor={tint} />
          <stop offset="1" stopColor="#faffe6" />
        </linearGradient>
        <g id="sFrond">
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={
                'M0 -186 C ' +
                (36 + i * 8) +
                ' -116 ' +
                (46 - i * 7) +
                ' -35 0 -9 C ' +
                (-46 + i * 7) +
                ' -35 ' +
                (-36 - i * 8) +
                ' -116 0 -186Z'
              }
              stroke="url(#sPetal)"
              strokeWidth={i === 0 || i === 10 ? 1.2 : 0.58}
              opacity={i === 0 || i === 10 ? 0.86 : 0.42}
            />
          ))}
          <circle cy="-186" r="2.8" fill="#ffe9ca" />
          <circle cy="-186" r="13" fill="url(#sHalo)" />
        </g>
      </defs>
      <circle r="188" fill="url(#sHalo)" opacity=".54" />
      <g className="sWheel">
        {Array.from({ length: petals }, (_, i) => (
          <use key={i} href="#sFrond" transform={'rotate(' + (360 * i) / petals + ')'} />
        ))}
      </g>
      <g className="sWheel inner">
        {Array.from({ length: petals * 2 }, (_, i) => (
          <ellipse
            key={i}
            rx="41"
            ry="73"
            cy="-56"
            stroke={tint}
            strokeWidth=".72"
            transform={'rotate(' + (180 * i) / petals + ')'}
          />
        ))}
      </g>
      {[25, 46, 103, 138, 162, 176].map((r, i) => (
        <circle
          key={r}
          r={r}
          stroke="#fff0de"
          opacity=".64"
          strokeWidth=".75"
          strokeDasharray={i % 2 ? '2 5' : undefined}
        />
      ))}
      <circle r="69" fill="url(#sHalo)" />
      <circle r="8" fill="#fff8dd" />
    </svg>
  )
})
