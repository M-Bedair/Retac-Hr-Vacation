import { useEffect, useRef } from 'react'

const cell = 14
const colors = Array.from({ length: 120 }, (_, i) => `hsl(${i * 3} 96% 53%)`)
const motionQuery = '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)'

export default function PixelTrail() {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const root = canvas.parentElement
    const ctx = canvas.getContext('2d')
    if (!ctx || !window.matchMedia) return
    const media = window.matchMedia(motionQuery)
    const pixels = new Map()
    const foreground = root.querySelectorAll('[data-trail-exclude]')
    let frame = null
    let lastTime = 0
    let colorIndex = 0
    let pointer = null
    let bounds = []
    let scale = 1

    function schedule() {
      if (frame === null && !document.hidden && media.matches) frame = requestAnimationFrame(draw)
    }

    function draw(time) {
      frame = null
      const decay = 0.94 ** ((time - lastTime) / (1000 / 60))
      lastTime = time
      let fading = false
      for (const [key, pixel] of pixels) {
        const { x, y, color } = pixel
        // Clear only previously painted cells, including fractional DPR edges.
        ctx.clearRect(x - 0.5, y - 0.5, cell, cell)
        if (key !== pointer?.head && key !== pointer?.tail) {
          pixel.heat *= decay
          if (pixel.heat < 0.02) {
            pixels.delete(key)
            continue
          }
          fading = true
        }
        ctx.globalAlpha = pixel.heat
        ctx.fillStyle = color
        ctx.fillRect(x, y, cell - 1, cell - 1)
      }
      if (fading) schedule()
    }

    function leave() {
      pointer = null
      if (pixels.size) {
        if (frame === null) lastTime = performance.now()
        schedule()
      }
    }

    function stop() {
      if (frame !== null) cancelAnimationFrame(frame)
      frame = null
      pixels.clear()
      pointer = null
      ctx.clearRect(0, 0, canvas.width, canvas.height)
    }

    function fit() {
      stop()
      if (!media.matches || document.hidden) {
        canvas.width = canvas.height = 0
        return
      }
      scale = Math.min(window.devicePixelRatio || 1, 2)
      const rect = canvas.getBoundingClientRect()
      canvas.width = Math.ceil(rect.width * scale)
      canvas.height = Math.ceil(rect.height * scale)
      ctx.setTransform(scale, 0, 0, scale, 0, 0)
      bounds = Array.from(foreground, node => {
        const box = node.getBoundingClientRect()
        return { left: box.left - rect.left, top: box.top - rect.top,
          right: box.right - rect.left, bottom: box.bottom - rect.top }
      })
    }

    function move(event) {
      if (!media.matches || document.hidden || event.pointerType !== 'mouse' ||
          event.target.closest('[data-trail-exclude]')) return leave()
      if (scale !== Math.min(window.devicePixelRatio || 1, 2)) fit()
      const rect = canvas.getBoundingClientRect()
      const px = Math.floor((event.clientX - rect.left) / cell) * cell
      const py = Math.floor((event.clientY - rect.top) / cell) * cell
      // Keep a single trailing neighbour on the dominant axis, including within-cell moves.
      const dx = px - (pointer?.x ?? px)
      const dy = py - (pointer?.y ?? py)
      let tail = pointer?.tail ?? (px - cell) + ':' + py
      if (dx || dy) {
        tail = Math.abs(dx) >= Math.abs(dy)
          ? (px - Math.sign(dx) * cell) + ':' + py
          : px + ':' + (py - Math.sign(dy) * cell)
      }
      pointer = { x: px, y: py, head: px + ':' + py, tail }
      for (const key of [pointer.head, pointer.tail]) {
        const [x, y] = key.split(':').map(Number)
        if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) continue
        if (bounds.some(b => x < b.right && x + cell > b.left && y < b.bottom && y + cell > b.top)) continue
        if (!pixels.has(key)) {
          pixels.set(key, { x, y, heat: 0, color: colors[colorIndex] })
          // A coprime stride visits all 120 hues before repeating.
          colorIndex = (colorIndex + 37) % colors.length
        }
        const pixel = pixels.get(key)
        pixel.heat = Math.min(1, pixel.heat + (key === pointer.head ? 1 : 0.4))
      }
      if (frame === null) lastTime = performance.now()
      schedule()
    }

    const observer = window.ResizeObserver && new ResizeObserver(fit)
    observer?.observe(root)
    foreground.forEach(node => observer?.observe(node))
    fit()
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerleave', leave)
    root.addEventListener('pointercancel', leave)
    window.addEventListener('resize', fit)
    window.addEventListener('blur', stop)
    document.addEventListener('visibilitychange', fit)
    media.addEventListener('change', fit)
    return () => {
      stop()
      observer?.disconnect()
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerleave', leave)
      root.removeEventListener('pointercancel', leave)
      window.removeEventListener('resize', fit)
      window.removeEventListener('blur', stop)
      document.removeEventListener('visibilitychange', fit)
      media.removeEventListener('change', fit)
    }
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1] h-full w-full opacity-70 dark:opacity-80" />
}
