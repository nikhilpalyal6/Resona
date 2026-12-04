import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'

export function Modal({ open, onClose, title, description, children, footer, maxWidth = 'max-w-md' }) {
  useEffect(() => {
    if (!open) return undefined
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.()
    }
    document.addEventListener('keydown', handleKey)
    return () => document.removeEventListener('keydown', handleKey)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        className="animate-backdrop fixed inset-0 bg-black/75 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div
        className={`animate-modal-enter relative z-10 w-full ${maxWidth} rounded-[16px] bg-[#1D2921] border border-[#39473B] shadow-[0_24px_60px_rgba(0,0,0,0.62)] overflow-hidden`}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4 border-b border-[#39473B]">
          <div>
            <h2 id="modal-title" className="text-base font-semibold text-[#F3F0E6]">
              {title}
            </h2>
            {description && (
              <p className="mt-1 text-xs text-[#A8B2A4] leading-relaxed">{description}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="h-8 w-8 rounded-[8px] flex items-center justify-center text-[#59685B] hover:text-[#F3F0E6] hover:bg-[#26362B] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5">{children}</div>

        {footer && (
          <div className="px-5 py-3.5 bg-[#18211B] border-t border-[#39473B] flex items-center justify-end gap-2.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  )
}
