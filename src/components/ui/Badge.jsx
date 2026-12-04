export function Badge({ children, tone = 'neutral', dot = false, pulse = false, className = '' }) {
  const tones = {
    neutral: 'bg-[#18211B] text-[#A8B2A4] border-[#39473B]',
    accent: 'bg-[rgba(168,213,160,0.12)] text-[#C2E5AD] border-[rgba(168,213,160,0.35)]',
    demo: 'bg-[#18211B] text-[#A8B2A4] border-[#39473B]',
    user: 'bg-[rgba(168,213,160,0.14)] text-[#C2E5AD] border-[rgba(168,213,160,0.4)]',
    gold: 'bg-[rgba(214,185,120,0.11)] text-[#D6B978] border-[rgba(214,185,120,0.35)]',
    warn: 'bg-[rgba(214,185,120,0.11)] text-[#D6B978] border-[rgba(214,185,120,0.34)]',
    rec: 'bg-[rgba(212,132,106,0.12)] text-[#D4846A] border-[rgba(212,132,106,0.34)]',
  }

  const dotColor = {
    neutral: 'bg-[#59685B]',
    accent: 'bg-[#A8D5A0]',
    demo: 'bg-[#59685B]',
    user: 'bg-[#C2E5AD]',
    gold: 'bg-[#D6B978]',
    warn: 'bg-[#D6B978]',
    rec: 'bg-[#D4846A]',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium tracking-wide leading-5 whitespace-nowrap ${tones[tone]} ${className}`}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5">
          {pulse && (
            <span
              className={`animate-rec-ring absolute inline-flex h-full w-full rounded-full ${dotColor[tone]}`}
            />
          )}
          <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${dotColor[tone]}`} />
        </span>
      )}
      {children}
    </span>
  )
}
