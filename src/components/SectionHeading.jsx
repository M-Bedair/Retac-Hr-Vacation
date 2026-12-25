import { Search } from 'lucide-react'

export function SectionHeading({ title, subtitle, children }) {
  return (
    <div className="section-heading flex flex-wrap items-center justify-between gap-4 border-b border-line pb-[18px] max-[560px]:flex-col max-[560px]:items-stretch">
      <div className="me-auto">
        <h3 className="text-lg font-semibold tracking-[-.01em] text-ink-900">{title}</h3>
        {subtitle && <p className="mt-1 text-xs text-ink-500">{subtitle}</p>}
      </div>
      {children}
    </div>
  )
}

export function SectionSearch({ label, value, onChange, autoFocus = false }) {
  return (
    <div className="flex min-w-0 items-center gap-2 rounded-lg border border-line bg-canvas px-3 py-2 transition-colors focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
      <Search size={15} aria-hidden="true" className="shrink-0 text-ink-500" />
      <input autoFocus={autoFocus} aria-label={label} placeholder={label} value={value}
        onChange={event => onChange(event.target.value)}
        className="min-w-0 flex-1 bg-transparent text-[13.5px] text-ink-900 outline-none placeholder:text-ink-500" />
    </div>
  )
}
