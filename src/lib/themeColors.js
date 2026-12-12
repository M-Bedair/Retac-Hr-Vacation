import { useTheme } from '../state/ThemeContext'
import { leaveTypeMeta } from './leaveRules'

// Leave type colours come from leaveRules (the source of truth for the three types).
// Light values are the ones the app shipped with; dark values are the same hues
// lifted so they stay readable on the dark surface.
const LEAVE_COLORS = {
  annual: {
    light: { color: '#4F46E5', soft: '#EEF0FF' },
    dark: { color: '#A5AAFB', soft: 'rgba(107, 111, 242, 0.18)' },
  },
  casual: {
    light: { color: '#F59E0B', soft: '#FEF4E6' },
    dark: { color: '#F5B44C', soft: 'rgba(245, 158, 11, 0.16)' },
  },
  official: {
    light: { color: '#22C55E', soft: '#E9F9F0' },
    dark: { color: '#5ED39A', soft: 'rgba(34, 197, 94, 0.16)' },
  },
}

export function leaveStyle(type, theme) {
  const meta = leaveTypeMeta(type)
  const pair = LEAVE_COLORS[meta.value] || LEAVE_COLORS.annual
  const colors = theme === 'dark' ? pair.dark : pair.light
  return { ...meta, ...colors }
}

export function useLeaveStyle(type) {
  const { theme } = useTheme()
  return leaveStyle(type, theme)
}

const AVATAR_PALETTE = {
  light: [
    ['#EEF0FF', '#4F46E5'],
    ['#E9F9F0', '#12855A'],
    ['#FEF4E6', '#B45309'],
    ['#FDECEC', '#C0392B'],
    ['#F0EBFF', '#6D28D9'],
    ['#E6F6FB', '#0E7490'],
  ],
  dark: [
    ['#282D4C', '#A5AAFB'],
    ['#13302A', '#5ED39A'],
    ['#33260F', '#F5B44C'],
    ['#3A1D1D', '#F49189'],
    ['#2B1F45', '#BA9BF7'],
    ['#12303A', '#7FD6EE'],
  ],
}

export function avatarPalette(theme) {
  return theme === 'dark' ? AVATAR_PALETTE.dark : AVATAR_PALETTE.light
}

const CHART_COLORS = {
  light: {
    grid: '#EFF1F8',
    tick: '#A9AEC0',
    tooltipBg: '#FFFFFF',
    tooltipBorder: '#EDEFF6',
    tooltipText: '#171A26',
    accent: '#4F46E5',
    danger: '#EF4444',
    empty: '#EDEFF6',
  },
  dark: {
    grid: '#232838',
    tick: '#80889D',
    tooltipBg: '#1C2130',
    tooltipBorder: '#2E3546',
    tooltipText: '#ECEFF7',
    accent: '#8E93F7',
    danger: '#F49189',
    empty: '#262C3A',
  },
}

export function chartColors(theme) {
  return theme === 'dark' ? CHART_COLORS.dark : CHART_COLORS.light
}

export function useChartColors() {
  const { theme } = useTheme()
  return chartColors(theme)
}
