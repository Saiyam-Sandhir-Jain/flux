// components/ResultPanel.js

import { useEffect, useRef } from 'react';
import { animate } from '../utils/motion';

const StatRow = ({ label, value }) => (
  <div className="flex items-center justify-between">
    <span className="text-xs text-ink-muted">{label}</span>
    <span className="font-mono text-sm text-ink">{value}</span>
  </div>
);

export const ResultPanel = ({ result, onClose }) => {
  const panelRef = useRef(null);
  const { num_nodes, num_edges, is_dag } = result;

  // Motion 4: submit result. Slide and settle in, the one orchestrated moment.
  useEffect(() => {
    if (!panelRef.current) return;
    animate({
      targets: panelRef.current,
      translateY: [12, 0],
      opacity: [0, 1],
      duration: 220,
      easing: 'easeOutQuad',
    });
  }, []);

  return (
    <div
      ref={panelRef}
      className={`w-72 rounded border px-3.5 py-3 shadow-panel ${
        is_dag ? 'border-success bg-success-soft' : 'border-warning bg-warning-soft'
      }`}
    >
      <div className="mb-2 flex items-center gap-2">
        <span
          className={`h-1.5 w-1.5 rounded-full ${is_dag ? 'bg-success' : 'bg-warning'}`}
        />
        <span className="text-xs font-medium font-title text-ink">
          {is_dag ? 'Valid pipeline' : 'Cycle detected'}
        </span>
        <button
          onClick={onClose}
          className="ml-auto text-ink-muted transition-colors duration-150 hover:text-ink"
          aria-label="Dismiss"
        >
          ×
        </button>
      </div>
      <div className="flex flex-col gap-1">
        <StatRow label="Nodes" value={num_nodes} />
        <StatRow label="Edges" value={num_edges} />
        <StatRow label="is_dag" value={String(is_dag)} />
      </div>
      {!is_dag && (
        <p className="mt-2 text-[11px] leading-snug text-ink-muted">
          This pipeline has a cycle. The affected edges are highlighted amber on the canvas.
        </p>
      )}
    </div>
  );
};
