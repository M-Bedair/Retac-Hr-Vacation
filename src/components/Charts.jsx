import {useI18n} from '../i18n/I18nContext'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { useChartColors } from '../lib/themeColors'

function tooltipStyle(colors) {
  return {
    contentStyle: {
      borderRadius: 12,
      border: `1px solid ${colors.tooltipBorder}`,
      background: colors.tooltipBg,
      color: colors.tooltipText,
      fontSize: 12,
    },
    itemStyle: { color: colors.tooltipText },
    labelStyle: { color: colors.tooltipText, fontWeight: 600 },
  }
}

export function DonutChart({ data, total, centerLabel = 'days', daysLabel = 'days', emptyLabel = 'No data' }) {
  const {num}=useI18n()
  const colors = useChartColors()
  const sum = data.reduce((acc, item) => acc + item.value, 0)
  const { contentStyle, itemStyle, labelStyle } = tooltipStyle(colors)
  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={232}>
        <PieChart>
          <Pie
            data={data.length ? data : [{ name: emptyLabel, value: 1, color: colors.empty }]}
            dataKey="value"
            innerRadius={64}
            outerRadius={94}
            paddingAngle={data.length > 1 ? 2 : 0}
            stroke="none"
            startAngle={90}
            endAngle={-270}
          >
            {(data.length ? data : [{ color: colors.empty }]).map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
          <Tooltip
            formatter={(value, name) => [`${num(value)} ${daysLabel}`, name]}
            contentStyle={contentStyle}
            itemStyle={itemStyle}
            labelStyle={labelStyle}
          />
        </PieChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-[22px] font-extrabold text-ink-900">{num(total ?? sum)}</span>
        <span className="text-[11px] font-medium text-ink-400">{centerLabel}</span>
      </div>
    </div>
  )
}

export function TrendChart({ data, color, daysLabel = 'days', seriesLabel = 'Leave days' }) {
  const {num}=useI18n()
  const colors = useChartColors()
  const stroke = color || colors.accent
  const { contentStyle, itemStyle, labelStyle } = tooltipStyle(colors)
  return (
    <ResponsiveContainer width="100%" height={232}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={stroke} stopOpacity={0.22} />
            <stop offset="100%" stopColor={stroke} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="4 6" stroke={colors.grid} vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: colors.tick }} dy={8} />
        <YAxis tickFormatter={num} tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: colors.tick }} width={44} allowDecimals={false} />
        <Tooltip
          formatter={(value) => [`${num(value)} ${daysLabel}`, seriesLabel]}
          contentStyle={contentStyle}
          itemStyle={itemStyle}
          labelStyle={labelStyle}
          cursor={{ stroke: colors.grid }}
        />
        <Area type="monotone" dataKey="days" stroke={stroke} strokeWidth={2.5} fill="url(#trendFill)" dot={false} activeDot={{ r: 4 }} />
      </AreaChart>
    </ResponsiveContainer>
  )
}
