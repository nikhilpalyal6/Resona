/**
 * Segmented studio dB level meter with emerald-to-champagne-to-terracotta headroom scale.
 */
export function AudioMeter({
  level = 0, // 0..100
  peakDb = -60,
  label = 'Input Level',
  segments = 20,
  active = true,
  className = '',
}) {
  const clamped = Math.max(0, Math.min(100, level))
  const activeCount = active ? Math.round((clamped / 100) * segments) : 0

  const getSegmentColor = (idx) => {
    const ratio = (idx + 1) / segments
    if (idx >= activeCount) return 'bg-[#1D2921]'
    if (ratio > 0.88) return 'bg-[#D4846A]'
    if (ratio > 0.7) return 'bg-[#D6B978]'
    return 'bg-[#A8D5A0]'
  }

  return (
    <div className={className}>
      <div className="flex items-center justify-between text-[11px] mb-1.5">
        <span className="text-[#A8B2A4] font-medium">{label}</span>
        <span className="font-mono-tech text-[#59685B]">
          {active ? `${peakDb} dBFS` : '-- dBFS'}
        </span>
      </div>
      <div
        className="grid gap-1 p-1.5 rounded-[8px] bg-[#0C110E] border border-[#26362B]"
        style={{ gridTemplateColumns: `repeat(${segments}, minmax(0, 1fr))` }}
        role="meter"
        aria-label={label}
        aria-valuenow={clamped}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        {Array.from({ length: segments }).map((_, idx) => (
          <span
            key={idx}
            className={`h-2.5 rounded-[2px] transition-colors duration-75 ${getSegmentColor(idx)}`}
          />
        ))}
      </div>
    </div>
  )
}
