/* From Uiverse.io by vinodjangid07 - https://uiverse.io/vinodjangid07/smart-emu-83
   MIT License, Copyright (c) vinodjangid07 (Vinod Jangid) */
import { useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2, X } from 'lucide-react'
import { useI18n } from '../i18n/I18nContext'
import './DeleteAction.css'

export default function DeleteAction({ title, item, onDelete, disabled, onBlocked }) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const dialog = useRef(null)
  const trigger = useRef(null)

  useLayoutEffect(() => {
    if (!open) return
    const node = dialog.current
    const button = trigger.current
    node.showModal()
    node.querySelector('button').focus()
    return () => {
      node.close()
      if (button.isConnected) button.focus({ preventScroll: true })
    }
  }, [open])

  function cancel() {
    if (!pending.current) setOpen(false)
  }

  async function confirm() {
    if (pending.current || disabled) return
    pending.current = true
    setBusy(true)
    try {
      await (onBlocked || onDelete)()
    } finally {
      pending.current = false
      setBusy(false)
      setOpen(false)
    }
  }

  function trap(event) {
    if (event.key !== 'Tab') return
    event.preventDefault()
    const buttons = [...event.currentTarget.querySelectorAll('button:enabled')]
    if (!buttons.length) return
    const index = buttons.indexOf(document.activeElement)
    buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length].focus()
  }

  return (
    <>
      <span className="delete-slot">
        <button ref={trigger} type="button" disabled={disabled} title={title} aria-label={title + ' ' + item}
        className="delete-trigger"
        onClick={onBlocked || (() => setOpen(true))}>
          <svg viewBox="0 0 448 512" aria-hidden="true" fill="white"><path d="M135.2 17.7L128 32H32C14.3 32 0 46.3 0 64S14.3 96 32 96H416c17.7 0 32-14.3 32-32s-14.3-32-32-32H320l-7.2-14.3C307.4 6.8 296.3 0 284.2 0H163.8c-12.1 0-23.2 6.8-28.6 17.7zM416 128H32L53.2 467c1.6 25.3 22.6 45 47.9 45H346.9c25.3 0 46.3-19.7 47.9-45L416 128z"/></svg>
          <span>{t('deleteAction')}</span>
        </button>
      </span>
      {open && createPortal(
        <dialog ref={dialog} className="delete-dialog" aria-labelledby="delete-title" aria-describedby="delete-message"
          onKeyDown={trap} onCancel={event => { event.preventDefault(); cancel() }}
          onClick={event => { if (event.target === event.currentTarget) cancel() }}>
          <div className="relative p-[26px] text-center">
            <div className="mx-auto mb-3.5 grid h-[52px] w-[52px] place-items-center rounded-2xl bg-danger-soft text-danger">
              <Trash2 size={24} aria-hidden="true" />
            </div>
            <h3 id="delete-title" className="text-[19px] font-extrabold">{title}</h3>
            <p id="delete-message" className="mt-2 text-sm leading-relaxed text-ink-700">
              <bdi className="block font-semibold [overflow-wrap:anywhere]">{item}</bdi>
              {t('confirmDelete')}
            </p>
            <div className="mt-[22px] grid grid-cols-2 gap-2.5 text-sm font-bold">
              <button type="button" disabled={busy} className="h-11 rounded-xl border border-line bg-canvas" onClick={cancel}>{t('cancelDelete')}</button>
              <button type="button" disabled={busy || disabled} className="h-11 rounded-xl bg-rose-700 text-white hover:bg-rose-800 disabled:opacity-60" onClick={confirm}>{t('deleteAction')}</button>
            </div>
            <button type="button" disabled={busy} aria-label={t('close')} onClick={cancel}
              className="absolute end-3 top-3 grid h-9 w-9 place-items-center rounded-lg text-ink-500 hover:bg-canvas">
              <X size={17} />
            </button>
          </div>
        </dialog>, document.body)}
    </>
  )
}
