// components/ThemeToggle.js
//
// A simple binary switch between the light "paper" theme and the
// original dark theme (see theme.js for both palettes). Clicking it
// flips a boolean; index.css transitions the underlying CSS variables
// so the change cross-fades instead of snapping.

export const ThemeToggle = ({ isDark, onChange }) => (
  <button
    type="button"
    role="switch"
    aria-checked={isDark}
    aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    onClick={() => onChange(!isDark)}
    className="theme-toggle relative flex h-6 w-11 shrink-0 items-center rounded-full border border-border-idle bg-surface-hover transition-colors duration-150"
  >
    <span
      className="absolute left-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full border border-ink bg-surface transition-transform duration-150"
      style={{
        transform: isDark ? 'translateX(20px)' : 'translateX(0px)',
        width: '18px',
        height: '18px',
      }}
    >
      {isDark ? (
        <MoonIcon className="h-2.5 w-2.5 text-ink-muted" />
      ) : (
        <SunIcon className="h-2.5 w-2.5 text-ink-muted" />
      )}
    </span>
  </button>
);

const SunIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={className}>
    <circle cx="12" cy="12" r="4" />
    <path
      strokeLinecap="round"
      d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"
    />
  </svg>
);

const MoonIcon = ({ className }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className={className}>
    <path strokeLinecap="round" strokeLinejoin="round" d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
  </svg>
);
