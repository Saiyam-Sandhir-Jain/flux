// submit.js
//
// Assumption: the assessment instructions don't specify the backend's
// base URL. Defaulting to http://localhost:8000 (FastAPI's uvicorn
// default), overridable via REACT_APP_API_URL for other environments.
//
// The result/error toast itself is NOT rendered here. It lives in
// components/ResultToast.js, mounted inside `main` in App.js. That's what
// lets it sit inside the canvas column (so it can never cover the
// inspector) instead of being fixed to the header where this button is.

import { useState } from 'react';
import { useStore } from './store';
import { shallow } from 'zustand/shallow';

// Vite exposes env vars via import.meta.env, and only ones prefixed
// VITE_ are statically replaced at build time (see .env.example).
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const selector = (state) => ({
  nodes: state.nodes,
  edges: state.edges,
  markCycleEdges: state.markCycleEdges,
  clearCycleEdges: state.clearCycleEdges,
  setSubmitResult: state.setSubmitResult,
  setSubmitError: state.setSubmitError,
});

export const SubmitButton = () => {
  const { nodes, edges, markCycleEdges, clearCycleEdges, setSubmitResult, setSubmitError } =
    useStore(selector, shallow);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`${API_URL}/pipelines/parse`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nodes, edges }),
      });

      if (!response.ok) {
        throw new Error(`Backend responded with ${response.status}`);
      }

      const data = await response.json();
      setSubmitResult(data);

      if (data.is_dag) {
        clearCycleEdges();
      } else {
        markCycleEdges(nodes, edges);
      }
    } catch (err) {
      setSubmitError(err.message || 'Could not reach the backend.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <button
      onClick={handleSubmit}
      disabled={isLoading}
      className="rounded border border-accent bg-accent-soft px-4 py-1.5 text-xs font-medium
        text-ink transition-colors duration-150 hover:bg-accent hover:text-canvas
        disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isLoading ? 'Checking pipeline…' : 'Run pipeline check'}
    </button>
  );
};
