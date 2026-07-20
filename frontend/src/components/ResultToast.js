// components/ResultToast.js
//
// Mounted inside `main` (see App.js), not fixed to the viewport. `main`
// is the flex-1 sibling that already shrinks automatically when
// NodeInspector's width grows open, so anchoring this toast to `main`'s
// own top-right corner, not the window's, means it can never cover the
// inspector, and it slides in sync with the inspector's open/close
// animation for free, since that's just ordinary flexbox layout
// responding to the sibling's width changing every frame. No need to
// track the inspector's open/closed state here at all.

import { useStore } from '../store';
import { shallow } from 'zustand/shallow';
import { ResultPanel } from './ResultPanel';
import { API_URL } from '../submit';

const selector = (state) => ({
  submitResult: state.submitResult,
  submitError: state.submitError,
  clearSubmitResult: state.clearSubmitResult,
  clearSubmitError: state.clearSubmitError,
});

export const ResultToast = () => {
  const { submitResult, submitError, clearSubmitResult, clearSubmitError } = useStore(
    selector,
    shallow
  );

  if (!submitResult && !submitError) return null;

  return (
    <div className="pointer-events-none absolute right-4 top-4 z-40">
      <div className="pointer-events-auto">
        {submitError && (
          <div className="rounded border border-error bg-error-soft px-3 py-2 font-mono text-xs text-ink shadow-panel">
            {submitError}. Is the backend running on {API_URL}?
            <button
              onClick={clearSubmitError}
              className="ml-2 text-ink-muted transition-colors duration-150 hover:text-ink"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        )}
        {submitResult && <ResultPanel result={submitResult} onClose={clearSubmitResult} />}
      </div>
    </div>
  );
};
