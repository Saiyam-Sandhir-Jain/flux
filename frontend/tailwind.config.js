/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // Canvas + surfaces
        canvas: 'var(--color-canvas)',
        surface: 'var(--color-surface)',
        'surface-hover': 'var(--color-surface-hover)',
        'surface-raised': 'var(--color-surface-raised)',

        // Text
        ink: 'var(--color-ink)',
        'ink-muted': 'var(--color-ink-muted)',

        // Borders / state
        'border-idle': 'var(--color-border-idle)',
        accent: 'var(--color-accent)',
        'accent-soft': 'var(--color-accent-soft)',
        warning: 'var(--color-warning)',
        'warning-soft': 'var(--color-warning-soft)',
        error: 'var(--color-error)',
        'error-soft': 'var(--color-error-soft)',
        success: 'var(--color-success)',
        'success-soft': 'var(--color-success-soft)',

        // Canvas grid dots
        'grid-dot': 'var(--color-grid-dot)',
      },
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Source Serif 4"', 'Lora', 'Georgia', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        // Titles swap serif <-> sans as the light/dark slider crosses its
        // midpoint (see src/theme.js applyTheme). Everything else keeps a
        // fixed family regardless of slider position.
        title: ['var(--font-title)'],
      },
      fontSize: {
        xs: ['11px', '16px'],
        sm: ['12px', '18px'],
        base: ['13px', '20px'],
        md: ['15px', '22px'],
        lg: ['18px', '26px'],
      },
      borderRadius: {
        DEFAULT: '5px',
        sm: '4px',
        md: '6px',
      },
      borderWidth: {
        DEFAULT: '1.5px',
      },
      transitionDuration: {
        150: '150ms',
      },
    },
  },
  plugins: [],
};
