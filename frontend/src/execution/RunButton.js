// execution/RunButton.js
//
// Sibling to submit.js's SubmitButton, deliberately not merged with it:
// "Run pipeline check" validates graph shape against the backend, this
// actually executes the client-lane nodes (see utils/executor.js) and
// produces real output (a download). Same isLoading/store-selector shape,
// different action.

import { useState } from 'react';
import { useStore } from '../store';
import { shallow } from 'zustand/shallow';
import { runPipeline } from '../utils/executor';

const selector = (state) => ({
  nodes: state.nodes,
  edges: state.edges,
  setExecutionRunning: state.setExecutionRunning,
  setNodeExecutionState: state.setNodeExecutionState,
  setExecutionDone: state.setExecutionDone,
  setExecutionError: state.setExecutionError,
});

export const RunButton = () => {
  const { nodes, edges, setExecutionRunning, setNodeExecutionState, setExecutionDone, setExecutionError } =
    useStore(selector, shallow);
  const [isRunning, setIsRunning] = useState(false);

  const handleRun = async () => {
    setIsRunning(true);
    setExecutionRunning();
    try {
      await runPipeline(nodes, edges, {
        onNodeUpdate: (nodeId, patch) => setNodeExecutionState(nodeId, patch),
      });
      setExecutionDone();
    } catch (err) {
      setExecutionError(err.message || 'Pipeline run failed.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <button
      onClick={handleRun}
      disabled={isRunning}
      className="rounded border border-success bg-success-soft px-4 py-1.5 text-xs font-medium
        text-ink transition-colors duration-150 hover:bg-success hover:text-canvas
        disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isRunning ? 'Running…' : 'Run pipeline'}
    </button>
  );
};
