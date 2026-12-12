import { useEffect } from 'react'
import { X } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'

export default function Modal({ open, onClose, title, subtitle, children, footer, width = 'max-w-2xl' }) {
  const { t } = useI18n()
  useEffect(() => {
    if (!open) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-scrim/40 p-4 backdrop-blur-[2px] sm:items-center" onMouseDown={onClose}>
      <div
        className={`my-auto w-full ${width} rounded-xl2 bg-surface shadow-pop`}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-ink-900">{title}</h2>
            {subtitle ? <p className="mt-1 text-xs text-ink-400">{subtitle}</p> : null}
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-ink-400 transition hover:bg-canvas hover:text-ink-700" aria-label={t('close')}>
            <X size={18} />
          </button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer ? <div className="border-t border-line px-6 py-4">{footer}</div> : null}
      </div>
    </div>
  )
}
