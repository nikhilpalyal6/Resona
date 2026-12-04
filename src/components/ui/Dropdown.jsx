import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown } from 'lucide-react'

export function Dropdown({
  label,
  value,
  options,
  onChange,
  placeholder = 'Select an option',
  disabled = false,
  className = '',
}) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const selectedOption = options.find((opt) => opt.value === value)

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [])

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      {label && (
        <label className="block text-xs font-medium text-[#A8B2A4] mb-1.5">{label}</label>
      )}
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="w-full h-10 px-3.5 rounded-[10px] bg-[#18211B] border border-[#39473B] hover:border-[#59685B] text-left flex items-center justify-between gap-2 text-sm text-[#F3F0E6] transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <span className="truncate">
          {selectedOption ? selectedOption.label : <span className="text-[#59685B]">{placeholder}</span>}
        </span>
        <ChevronDown
          className={`h-4 w-4 text-[#59685B] shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180 text-[#A8D5A0]' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className="animate-dropdown absolute z-40 mt-1.5 w-full max-h-60 overflow-y-auto rounded-[12px] bg-[#1D2921] border border-[#39473B] shadow-[0_14px_32px_rgba(0,0,0,0.5)] p-1"
        >
          {options.length === 0 ? (
            <div className="px-3 py-2 text-xs text-[#59685B]">No options available</div>
          ) : (
            options.map((opt) => {
              const isSelected = opt.value === value
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    onChange(opt.value)
                    setOpen(false)
                  }}
                  className={`w-full px-3 py-2 rounded-[8px] text-left text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[rgba(168,213,160,0.14)] text-[#F3F0E6]'
                      : 'text-[#A8B2A4] hover:bg-[#26362B] hover:text-[#F3F0E6]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{opt.label}</div>
                    {opt.hint && (
                      <div className="truncate text-[11px] text-[#59685B]">{opt.hint}</div>
                    )}
                  </div>
                  {isSelected && <Check className="h-3.5 w-3.5 text-[#A8D5A0] shrink-0" />}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
