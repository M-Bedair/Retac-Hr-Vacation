import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { X } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'

export default function Modal({ open, onClose, title, subtitle, children, footer, width = 'max-w-2xl' }) {
  const { t } = useI18n()
  const dialog = useRef(null)
  const close = useRef(onClose)
  close.current = onClose

  useEffect(() => {
    if (!open) return undefined
    const trigger = document.activeElement
    dialog.current?.focus()
    const onKey = (event) => {
      if (event.key === 'Escape') close.current()
      if (event.key !== 'Tab' || !dialog.current) return
      const controls = dialog.current.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled)')
      const first = controls[0]
      const last = controls[controls.length - 1]
      const edge = event.shiftKey ? first : last
      if (document.activeElement === edge || document.activeElement === dialog.current) {
        event.preventDefault()
        ;(event.shiftKey ? last : first)?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
      trigger?.focus()
    }
  }, [open])

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-scrim/40 p-4 backdrop-blur-[2px] sm:items-center"
          onMouseDown={onClose}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className={`my-auto w-full ${width} rounded-xl2 bg-surface shadow-pop`}
            onMouseDown={(event) => event.stopPropagation()}
            ref={dialog}
            tabIndex={-1}
            role="dialog"
            aria-modal="true" aria-label={title}
            initial={{ opacity: 0, y: 48 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 48 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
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
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}