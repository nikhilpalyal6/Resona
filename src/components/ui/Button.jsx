export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  className = '',
  disabled = false,
  loading = false,
  type = 'button',
  icon: Icon,
  ...props
}) {
  const variants = {
    primary:
      'bg-[#A8D5A0] text-[#101612] hover:bg-[#C2E5AD] border border-[#A8D5A0] hover:border-[#C2E5AD] font-medium shadow-sm',
    secondary:
      'bg-[#1D2921] text-[#F3F0E6] hover:bg-[#26362B] border border-[#39473B] hover:border-[#59685B]',
    ghost:
      'bg-transparent text-[#A8B2A4] hover:text-[#F3F0E6] hover:bg-[#1D2921] border border-transparent',
    danger:
      'bg-[rgba(212,132,106,0.12)] text-[#D4846A] hover:bg-[rgba(212,132,106,0.2)] border border-[rgba(212,132,106,0.34)]',
  }

  const sizes = {
    sm: 'h-8 px-3 text-xs gap-1.5 rounded-[8px]',
    md: 'h-9 px-4 text-sm gap-2 rounded-[10px]',
    lg: 'h-11 px-5 text-sm gap-2 rounded-[10px]',
  }

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`btn-sheen inline-flex items-center justify-center font-medium whitespace-nowrap select-none cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {loading ? (
        <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      ) : (
        Icon && <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
      )}
      {children && <span className="inline-flex items-center gap-1.5">{children}</span>}
    </button>
  )
}
