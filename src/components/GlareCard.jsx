import { useEffect, useRef } from 'react'

const pointerMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export default function GlareCard({ className, children }) {
  const layer = useRef(null)

  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia(pointerMotion)
    const light = layer.current
    const card = light.parentElement
    let frame = null
    let x, y

    function hide() {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      light.removeAttribute('data-lit')
    }

    function draw() {
      frame = null
      const rect = light.getBoundingClientRect()
      light.style.setProperty('--glare-x', x - rect.left + 'px')
      light.style.setProperty('--glare-y', y - rect.top + 'px')
      light.setAttribute('data-lit', '')
    }

    function move(event) {
      if (event.pointerType !== 'mouse' || !media.matches) return hide()
      x = event.clientX
      y = event.clientY
      if (frame === null) frame = requestAnimationFrame(draw)
    }

    card.addEventListener('pointermove', move)
    card.addEventListener('pointerleave', hide)
    card.addEventListener('pointercancel', hide)
    window.addEventListener('blur', hide)
    media.addEventListener('change', hide)
    return () => {
      hide()
      card.removeEventListener('pointermove', move)
      card.removeEventListener('pointerleave', hide)
      card.removeEventListener('pointercancel', hide)
      window.removeEventListener('blur', hide)
      media.removeEventListener('change', hide)
    }
  }, [])

  return (
    <div className={`relative isolate ${className}`}>
      <span ref={layer} className="card-glare" aria-hidden="true" />
      {children}
    </div>
  )
}
