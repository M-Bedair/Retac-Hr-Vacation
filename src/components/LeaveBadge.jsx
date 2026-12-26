import { digits } from '../i18n/format'
import { useLeaveStyle } from '../lib/themeColors'
import { useI18n } from '../i18n/I18nContext'

export default function LeaveBadge({ type, children }) {
  const meta = useLeaveStyle(type)
  const { t } = useI18n()
  const label = type === 'official' ? t('leaveTypes.official') : t(`leaveTypes.${type}`)
  return (
    <span className="chip" style={{ background: meta.soft, color: meta.color }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
      {children ?? label}
    </span>
  )
}

export function BalancePill({ value, suffix = 'days left' }) {
  const {locale}=useI18n()
  const negative = value < 0
  return (
    <span className={`chip ${negative ? 'bg-danger-soft text-danger' : value === 0 ? 'bg-warning-soft text-warning' : 'bg-success-soft text-success'}`}>
      {digits(value,locale)} {suffix}
    </span>
  )
}
