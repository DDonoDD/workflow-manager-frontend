export default function LayersDiagram() {
  return (
    <svg className="diagram" viewBox="0 0 540 380" aria-hidden="true">
      <defs>
        <linearGradient id="gold" x2="1" y2="0.4">
          {['#b58849', '#f1dcad', '#ffefc3', '#c29350', '#ecc884'].map((c, i) => (
            <stop key={c} offset={i / 4} stopColor={c} />
          ))}
        </linearGradient>
        <linearGradient id="silver" x2="1" y2="0.25">
          <stop stopColor="#79958e" />
          <stop offset=".42" stopColor="#eff3ed" />
          <stop offset="1" stopColor="#72948b" />
        </linearGradient>
        <linearGradient id="base" x2="1" y2=".6">
          <stop stopColor="#58897d" />
          <stop offset="1" stopColor="#183a35" />
        </linearGradient>
        <path
          id="plate"
          d="M92 101Q79 94 92 87L253 9Q270 1 287 9L448 87Q461 94 448 101L287 179Q270 187 253 179Z"
        />
      </defs>
      <g fill="none" stroke="#abd3c4" opacity=".34" strokeWidth=".8" strokeDasharray="4 5">
        <path d="M24 64 510 298M24 298 510 64M85 94V279M270 2V376M455 94V279" />
        <use href="#plate" y="188" />
      </g>
      {['base', 'silver', 'gold'].map((color, i) => (
        <g key={color} transform={'translate(0 ' + (156 - i * 70) + ')'}>
          <use href="#plate" y="12" fill={'url(#' + color + ')'} />
          <use href="#plate" y="6" fill={'url(#' + color + ')'} />
          <use href="#plate" y="12" fill="#072820" opacity=".28" />
          <use href="#plate" fill={'url(#' + color + ')'} stroke="#fff" strokeOpacity=".6" />
          {Array.from({ length: 26 }, (_, j) => (
            <use
              key={j}
              href="#plate"
              fill="none"
              stroke="#fff"
              strokeWidth=".65"
              opacity=".33"
              transform={'translate(270 94) scale(' + (0.95 - j * 0.032) + ') translate(-270 -94)'}
            />
          ))}
        </g>
      ))}
      <g stroke="#c6e5d7" opacity=".75" fill="none">
        <path d="M32 173H84L131 152M408 92H498M409 252H498" />
        {[
          [131, 152],
          [408, 92],
          [409, 252],
        ].map(([x, y]) => (
          <circle key={x} cx={x} cy={y} r={3} />
        ))}
      </g>
      <g fill="#e1eee7" fontSize="13" fontFamily="monospace">
        <text x="475" y="83">
          Au
        </text>
        <text x="32" y="164">
          Pd
        </text>
        <text x="475" y="243">
          Cu
        </text>
      </g>
    </svg>
  )
}
