/** @type {import('tailwindcss').Config} */
// Rəng dəyərləri docs/03-design-system.md və packages/shared/src/constants.ts (DESIGN_TOKENS) ilə eynidir.
// CSS dəyişənləri (--bg-canvas və s.) src/index.css-də gündüz/gecə rejimi üçün təyin olunur.
module.exports = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        canvas: 'var(--bg-canvas)',
        surface: 'var(--bg-surface)',
        subtle: 'var(--bg-subtle)',
        line: 'var(--border-default)',
        ink: 'var(--text-primary)',
        muted: 'var(--text-secondary)',
        brand: 'var(--brand-primary)',
        brandsoft: 'var(--brand-soft)',
        streak: 'var(--accent-streak)',
        success: 'var(--status-success)',
        danger: 'var(--status-error)',
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        card: '18px',
        control: '14px',
        pill: '999px',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        lift: 'var(--shadow-lift)',
      },
      maxWidth: {
        shell: '1080px',
      },
      keyframes: {
        'rise-in': {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'rise-in': 'rise-in 260ms ease-out both',
      },
    },
  },
  plugins: [],
};
