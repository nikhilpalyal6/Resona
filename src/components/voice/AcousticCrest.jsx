/**
 * Deterministic generative acoustic emblem with champagne gold center/halo when selected.
 */
export function AcousticCrest({ voice, active = false, size = 48, className = '' }) {
  const seed = (voice?.baseFreq || 160) + (voice?.name?.length || 8) * 13
  const bars = 24
  const radius = 16

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <circle
        cx="24"
        cy="24"
        r="22"
        stroke={active ? '#D6B978' : '#39473B'}
        strokeWidth={active ? '1.3' : '1'}
        strokeDasharray={voice?.isDemo && !active ? '2 3' : 'none'}
      />
      <circle cx="24" cy="24" r="9" stroke={active ? '#A8D5A0' : '#26362B'} strokeWidth="1" />
      <circle cx="24" cy="24" r="3" fill={active ? '#D6B978' : '#59685B'} />

      {Array.from({ length: bars }).map((_, idx) => {
        const angle = (idx / bars) * Math.PI * 2
        const amp = 2 + ((Math.sin(seed * 0.13 + idx * 1.4) + 1) * 0.5) * 5.5
        const x1 = 24 + Math.cos(angle) * (radius - 2)
        const y1 = 24 + Math.sin(angle) * (radius - 2)
        const x2 = 24 + Math.cos(angle) * (radius + amp)
        const y2 = 24 + Math.sin(angle) * (radius + amp)
        return (
          <line
            key={idx}
            x1={x1.toFixed(2)}
            y1={y1.toFixed(2)}
            x2={x2.toFixed(2)}
            y2={y2.toFixed(2)}
            stroke={active ? '#C2E5AD' : idx % 3 === 0 ? '#A8B2A4' : '#39473B'}
            strokeWidth="1.25"
            strokeLinecap="round"
          />
        )
      })}
    </svg>
  )
}
