import { useEffect, useRef } from 'react'
import { useSpring } from 'motion/react'

const spring = { stiffness: 100, damping: 10, mass: 0.5 }
const fineMotion = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export default function MagneticAction({ as: Action = 'button', disabled, className, starBorder = false, children, ...props }) {
  const ref = useRef(null)
  const x = useSpring(0, spring)
  const y = useSpring(0, spring)

  useEffect(() => {
    const node = ref.current
    if (!node || disabled || !window.matchMedia) return
    const media = window.matchMedia(fineMotion)
    const stopX = x.on('change', value => node.style.setProperty('--pull-x', value + 'px'))
    const stopY = y.on('change', value => node.style.setProperty('--pull-y', value + 'px'))
    const reset = () => { x.set(0); y.set(0) }
    const clear = () => { x.jump(0); y.jump(0) }
    const move = (event) => {
      if (event.pointerType !== 'mouse' || event.buttons || node.matches(':focus-visible')) return clear()
      const rect = node.getBoundingClientRect()
      const dx = event.clientX - rect.left - rect.width / 2
      const dy = event.clientY - rect.top - rect.height / 2
      const distance = Math.hypot(dx, dy)
      if (distance >= 120) return reset()
      // Preserve the proximity curve but limit travel for compact forms.
      const pull = Math.min(0.5 * (1 - distance / 120), 5 / Math.max(1, distance))
      x.set(dx * pull)
      y.set(dy * pull)
    }
    let visible = true
    const sync = () => {
      window.removeEventListener('pointermove', move)
      if (media.matches && visible) window.addEventListener('pointermove', move, { passive: true })
      else clear()
    }
    const observer = window.IntersectionObserver && new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      sync()
    })
    observer?.observe(node)
    sync()
    media.addEventListener('change', sync)
    window.addEventListener('blur', reset)
    window.addEventListener('scroll', reset, true)
    document.addEventListener('pointerleave', reset)
    document.addEventListener('keydown', clear)
    return () => {
      observer?.disconnect()
      media.removeEventListener('change', sync)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('blur', reset)
      window.removeEventListener('scroll', reset, true)
      document.removeEventListener('pointerleave', reset)
      document.removeEventListener('keydown', clear)
      clear()
      stopX()
      stopY()
    }
  }, [disabled, x, y])

  return (
    <Action ref={ref} disabled={disabled} className={className + ' magnetic-action'} {...props}>
      {starBorder && <span aria-hidden="true" className="star-border" />}
      {children}
    </Action>
  )
}
