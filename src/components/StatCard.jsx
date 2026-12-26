import {useI18n} from '../i18n/I18nContext'
import { digits } from '../i18n/format'
import GlareCard from './GlareCard'
export default function StatCard({ icon: Icon, label, value, hint, tone = 'up', accent = 'brand' }) {
  const {locale}=useI18n()
  const accents = {
    brand: 'bg-brand-50 text-accent',
    green: 'bg-success-soft text-success',
    amber: 'bg-warning-soft text-warning',
    red: 'bg-danger-soft text-danger',
    violet: 'bg-violet-soft text-violet',
  }
  const tones = {
    up: 'bg-success-soft text-success',
    down: 'bg-danger-soft text-danger',
    flat: 'bg-canvas text-ink-400',
  }
  return (
    <GlareCard className="card p-5">
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${accents[accent]}`}>
          <Icon size={16} strokeWidth={2.2} />
        </span>
        <span className="text-xs font-semibold text-ink-400">{label}</span>
      </div>
      <div className="mt-3 text-[26px] font-extrabold leading-none tracking-tight text-ink-900">{digits(value,locale)}</div>
      {hint ? (
        <div className="mt-3 flex items-center gap-1.5">
          <span className={`chip ${tones[tone]}`}>{hint}</span>
        </div>
      ) : null}
    </GlareCard>
  )
}
