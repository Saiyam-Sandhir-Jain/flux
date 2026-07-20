// theme.js
//
// Two fixed palettes — the light "paper" theme and the original dark
// theme — switched by a single boolean toggle (see ThemeToggle.js).
// Every Tailwind color in tailwind.config.js resolves to a CSS custom
// property; applyTheme just writes the chosen palette's values onto the
// root element, and index.css transitions those properties so flipping
// the toggle cross-fades instead of snapping.

export const LIGHT = {
  '--color-canvas': '#EEEADE',
  '--color-surface': '#F3EFE3',
  '--color-surface-hover': '#DDD9CD',
  '--color-surface-raised': '#F3EFE3',
  '--color-ink': '#0A0700',
  '--color-ink-muted': '#6B6255',
  '--color-border-idle': '#C9C2B0',
  '--color-border-hover': '#A79F89',
  '--color-accent': '#6B5140',
  '--color-accent-soft': 'rgba(107, 81, 64, 0.12)',
  // Kept visually distinct from accent so a cycle-flagged wire actually
  // reads as a different color, not just a different dash pattern.
  '--color-warning': '#B3401D',
  '--color-warning-soft': 'rgba(179, 64, 29, 0.12)',
  '--color-error': '#8C5A4A',
  '--color-error-soft': 'rgba(140, 90, 74, 0.12)',
  '--color-success': '#5C6B4A',
  '--color-success-soft': 'rgba(92, 107, 74, 0.12)',
  '--color-grid-dot': '#DED8C8',
  '--shadow-alpha': '0',
  '--shadow-panel-alpha': '0',
  '--font-title': '"Source Serif 4", Lora, Georgia, serif',
};

export const DARK = {
  '--color-canvas': '#0B0E14',
  '--color-surface': '#12151D',
  '--color-surface-hover': '#171B26',
  '--color-surface-raised': '#191D28',
  '--color-ink': '#E8EAED',
  '--color-ink-muted': '#8B93A7',
  '--color-border-idle': '#2A2F3A',
  '--color-border-hover': '#3A4152',
  '--color-accent': '#4C7CFF',
  '--color-accent-soft': 'rgba(76, 124, 255, 0.12)',
  '--color-warning': '#F5A623',
  '--color-warning-soft': 'rgba(245, 166, 35, 0.12)',
  '--color-error': '#C4534A',
  '--color-error-soft': 'rgba(196, 83, 74, 0.12)',
  '--color-success': '#4F9D6E',
  '--color-success-soft': 'rgba(79, 157, 110, 0.12)',
  '--color-grid-dot': '#232833',
  // Same ink-bordered, flat card + serif-title look as light mode — only
  // the color palette differs between the two themes now.
  '--shadow-alpha': '0',
  '--shadow-panel-alpha': '0',
  '--font-title': '"Source Serif 4", Lora, Georgia, serif',
};

export const THEME_STORAGE_KEY = 'pipeline-theme-dark';

export function applyTheme(isDark) {
  const vars = isDark ? DARK : LIGHT;
  const root = document.documentElement;
  Object.entries(vars).forEach(([key, value]) => root.style.setProperty(key, value));
  try {
    localStorage.setItem(THEME_STORAGE_KEY, isDark ? '1' : '0');
  } catch {
    // localStorage unavailable (private mode, etc.) — theme just won't persist.
  }
}
