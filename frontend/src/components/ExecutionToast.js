// components/ExecutionToast.js
//
// Same "mounted inside main, not the viewport" reasoning as ResultToast
// (see that file's comment) — anchored to `left-4` instead of `right-4`
// so the two toasts never collide when a pipeline check and a pipeline
// run both have something to show.

import { useStore } from '../store';
import { shallow } from 'zustand/shallow';

const selector = (state) => ({
  executionStatus: state.executionStatus,
  executionError: state.executionError,
  nodeExecutionState: state.nodeExecutionState,
  clearExecution: state.clearExecution,
});

const STATUS_LABEL = { running: 'running', done: 'done', error: 'error', skipped: 'skipped' };

export const ExecutionToast = () => {
  const { executionStatus, executionError, nodeExecutionState, clearExecution } = useStore(selector, shallow);
  if (executionStatus === 'idle') return null;

  const entries = Object.entries(nodeExecutionState);
  const dotColor = executionStatus === 'error' ? 'bg-error' : executionStatus === 'done' ? 'bg-success' : 'bg-accent';
  const title =
    executionStatus === 'running' ? 'Running pipeline…' : executionStatus === 'done' ? 'Pipeline finished' : 'Pipeline failed';

  return (
    <div className="pointer-events-none absolute left-4 top-4 z-40">
      <div className="pointer-events-auto w-64 rounded border border-border-idle bg-surface px-3.5 py-3 shadow-panel">
        <div className="mb-2 flex items-center gap-2">
          <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />
          <span className="text-xs font-medium font-title text-ink">{title}</span>
          {executionStatus !== 'running' && (
            <button
              onClick={clearExecution}
              className="ml-auto text-ink-muted transition-colors duration-150 hover:text-ink"
              aria-label="Dismiss"
            >
              ×
            </button>
          )}
        </div>
        {executionError && <p className="mb-2 text-[11px] leading-snug text-error">{executionError}</p>}
        <div className="flex flex-col gap-1">
          {entries.map(([nodeId, nodeState]) => {
            const warningCount = nodeState.warnings?.length || 0;
            const errorCount = nodeState.errors?.length || 0;
            return (
              <div key={nodeId} className="flex flex-col gap-0.5 font-mono text-[10px] text-ink-muted">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate">{nodeId}</span>
                  <span className="shrink-0">
                    {STATUS_LABEL[nodeState.status] || nodeState.status}
                    {nodeState.count != null ? ` (${nodeState.count})` : ''}
                    {warningCount > 0 && <span className="text-warning"> · {warningCount} warning{warningCount > 1 ? 's' : ''}</span>}
                    {errorCount > 0 && <span className="text-error"> · {errorCount} error{errorCount > 1 ? 's' : ''}</span>}
                  </span>
                </div>
                {/* First warning/error shown inline so the person doesn't have to
                    dig through devtools to see *why* — full list is a follow-up
                    if this turns out not to be enough context in practice. */}
                {nodeState.errors?.[0] && <span className="truncate text-error">{nodeState.errors[0]}</span>}
                {!nodeState.errors?.[0] && nodeState.warnings?.[0] && <span className="truncate text-warning">{nodeState.warnings[0]}</span>}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
