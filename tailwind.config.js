/** @type {import('tailwindcss').Config} */

// Every colour below resolves through a CSS variable defined in src/index.css.
// The light values in that file are the exact hex codes this theme shipped with,
// so light mode renders exactly as before. Dark mode only swaps the variables.
const token = (name) => `rgb(var(${name}) / <alpha-value>)`

export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: token('--brand-50'),
          100: token('--brand-100'),
          200: token('--brand-200'),
          300: token('--brand-300'),
          400: token('--brand-400'),
          500: token('--brand-500'),
          600: token('--brand-600'),
          700: token('--brand-700'),
          800: token('--brand-800'),
          900: token('--brand-900'),
        },
        ink: {
          900: token('--ink-900'),
          700: token('--ink-700'),
          500: token('--ink-500'),
          400: token('--ink-400'),
          300: token('--ink-300'),
        },
        canvas: token('--canvas'),
        surface: token('--surface'),
        line: token('--line'),
        scrim: token('--scrim'),
        accent: token('--accent'),
        success: { DEFAULT: token('--success'), soft: token('--success-soft') },
        danger: { DEFAULT: token('--danger'), soft: token('--danger-soft') },
        warning: { DEFAULT: token('--warning'), soft: token('--warning-soft') },
        violet: { DEFAULT: token('--violet'), soft: token('--violet-soft') },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Cairo', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'Helvetica Neue', 'Arial', 'sans-serif'],
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        pop: 'var(--shadow-pop)',
      },
      borderRadius: { xl2: '18px' },
    },
  },
  plugins: [],
}
