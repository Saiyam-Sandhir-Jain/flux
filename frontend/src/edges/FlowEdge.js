// edges/FlowEdge.js
//
// n8n-style curved wires (bezier, not orthogonal) with a signature
// connection-state visual: idle edges show an animated flow direction in
// the accent blue, edges flagged as part of a cycle (see utils/dag.js)
// switch to a dashed amber state. Hovering or selecting an edge reveals a
// delete button at its midpoint.

import { useEffect, useRef, useState, useMemo } from 'react';
import { EdgeLabelRenderer, useStore as useRFStore } from 'reactflow';
import { useStore } from '../store';
import { animate, isReducedMotion } from '../utils/motion';
import { buildAvoidingBezierPath } from '../utils/edgeRouting';

const nodeRectsSelector = (rfState) =>
  Array.from(rfState.nodeInternals.values()).map((n) => ({
    id: n.id,
    x: n.positionAbsolute?.x ?? n.position.x,
    y: n.positionAbsolute?.y ?? n.position.y,
    width: n.width ?? 220,
    height: n.height ?? 80,
  }));

export const FlowEdge = ({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  selected,
}) => {
  const allNodeRects = useRFStore(nodeRectsSelector);
  const obstacles = useMemo(
    () => allNodeRects.filter((n) => n.id !== source && n.id !== target),
    [allNodeRects, source, target]
  );
  const sideRef = useRef(null);
  const { path: edgePath, labelX, labelY, side } = buildAvoidingBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    obstacles,
    preferredSide: sideRef.current,
  });
  // Committed after render (not during) so this stays a pure render pass;
  // feeds back in as `preferredSide` next time to keep the curve sticky.
  useEffect(() => {
    sideRef.current = side;
  }, [side]);
  const pathRef = useRef(null);
  const [hovered, setHovered] = useState(false);
  const removeEdge = useStore((s) => s.removeEdge);
  const isCycle = data?.isCycle;
  const showDelete = hovered || selected;

  // Motion: edge creation. Animate stroke-dashoffset so the line looks
  // "drawn" rather than snapping in. Runs once, on mount, per edge.
  useEffect(() => {
    const el = pathRef.current;
    if (!el || isReducedMotion()) return;
    const length = el.getTotalLength();
    el.style.strokeDasharray = `${length}`;
    el.style.strokeDashoffset = `${length}`;
    animate({
      targets: el,
      strokeDashoffset: [length, 0],
      duration: 300,
      easing: 'easeOutQuad',
      complete: () => {
        el.style.strokeDasharray = '';
        el.style.strokeDashoffset = '';
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  return (
    <>
      <path
        ref={pathRef}
        id={id}
        d={edgePath}
        markerEnd={isCycle ? 'url(#edge-arrow-cycle)' : 'url(#edge-arrow-flow)'}
        className={isCycle ? 'edge-path edge-cycle' : 'edge-path edge-flow'}
      />
      {/* Wider, invisible hit-area so hovering the wire is easy even though
          the visible stroke itself is thin. */}
      <path
        d={edgePath}
        fill="none"
        stroke="transparent"
        strokeWidth={16}
        style={{ cursor: 'pointer' }}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
          className={`nodrag nopan transition-opacity duration-150 ${
            showDelete ? 'opacity-100' : 'opacity-0'
          }`}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          <button
            onClick={() => removeEdge(id)}
            title="Delete connection"
            className="flex h-4 w-4 items-center justify-center rounded-full border
              border-border-idle bg-surface text-[10px] leading-none text-ink-muted
              transition-colors duration-150 hover:border-error hover:text-error"
          >
            ×
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
};
