/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        navy: 'rgb(var(--c-navy) / <alpha-value>)',
        deep: 'rgb(var(--c-deep) / <alpha-value>)',
        gov: 'rgb(var(--c-gov) / <alpha-value>)',
        gold: 'rgb(var(--c-gold) / <alpha-value>)',
        'gold-dark': 'rgb(var(--c-gold-dark) / <alpha-value>)',
        'gold-light': 'rgb(var(--c-gold-light) / <alpha-value>)',
        ivory: 'rgb(var(--c-ivory) / <alpha-value>)',
        white: 'rgb(var(--c-white) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        muted: 'rgb(var(--c-muted) / <alpha-value>)',
        rule: 'rgb(var(--c-rule) / <alpha-value>)',
        'field-border': 'rgb(var(--c-field-border) / <alpha-value>)',
        'field-hover': 'rgb(var(--c-field-hover) / <alpha-value>)',
        'pale-blue': 'rgb(var(--c-pale-blue) / <alpha-value>)',
        ok: 'rgb(var(--c-ok) / <alpha-value>)',
        amber: 'rgb(var(--c-amber) / <alpha-value>)',
        'amber-bg': 'rgb(var(--c-amber-bg) / <alpha-value>)',
        'amber-line': 'rgb(var(--c-amber-line) / <alpha-value>)',
        err: 'rgb(var(--c-err) / <alpha-value>)',
        'err-text': 'rgb(var(--c-err-text) / <alpha-value>)',
        'err-bg': 'rgb(var(--c-err-bg) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Devanagari"', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Lora', '"Noto Serif Devanagari"', 'Georgia', 'serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Monaco', 'Consolas', 'monospace'],
      },
    },
  },
  plugins: [],
};

