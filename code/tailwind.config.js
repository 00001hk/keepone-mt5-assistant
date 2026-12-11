/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './KeepOneApp.tsx', './components/**/*.tsx', './src/**/*.tsx'],
  theme: {
    extend: {
      colors: {
        kc: {
          bg: 'var(--kc-bg)',
          surface: 'var(--kc-surface)',
          surface2: 'var(--kc-surface-2)',
          line: 'var(--kc-line)',
          ink: 'var(--kc-ink)',
          ink2: 'var(--kc-ink-2)',
          ink3: 'var(--kc-ink-3)',
          ink4: 'var(--kc-ink-4)',
          primary: 'var(--kc-primary)',
          primaryPress: 'var(--kc-primary-press)',
          primarySoft: 'var(--kc-primary-soft)',
          ok: 'var(--kc-ok)',
          warn: 'var(--kc-warn)',
          crit: 'var(--kc-crit)',
        },
      },
      borderRadius: {
        sm: 'var(--kc-r-sm)',
        md: 'var(--kc-r-md)',
        lg: 'var(--kc-r-lg)',
        xl: 'var(--kc-r-xl)',
      },
    },
  },
  plugins: [],
};
