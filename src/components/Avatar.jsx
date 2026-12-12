import { useTheme } from '../state/ThemeContext'
import { avatarPalette } from '../lib/themeColors'

function hash(text) {
  let value = 0
  for (let i = 0; i < text.length; i += 1) value = (value * 31 + text.charCodeAt(i)) % 9973
  return value
}

export function initials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function Avatar({ name = '', size = 36, className = '' }) {
  const { theme } = useTheme()
  const palette = avatarPalette(theme)
  const [bg, fg] = palette[hash(name) % palette.length]
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ${className}`}
      style={{ width: size, height: size, background: bg, color: fg, fontSize: size * 0.36 }}
    >
      {initials(name)}
    </span>
  )
}
