// components/PipelineMiniMap.js
//
// React Flow's built-in <MiniMap> only draws node rectangles — it has no
// notion of edges at all, so wires never showed up in the small preview
// panel. This renders a lightweight schematic SVG instead: node boxes,
// a curved line per edge, and a rectangle showing the currently visible
// area of the canvas (what the built-in one calls the "mask"). Rendered
// as a child of <ReactFlow> (not a sibling) specifically so useStore
// below has access to the live pan/zoom transform; `wrapperRef` is the
// canvas container's own ref, measured via ResizeObserver so the "visible
// area" size comes from the real element rather than an internal store
// field that can still be 0 on the very first render.
import { useEffect, useMemo, useState } from 'react';
import { useStore as useRFStore } from 'reactflow';

const PANEL_WIDTH = 200;
const PANEL_HEIGHT = 120;
const PAD = 24;
const FALLBACK_WIDTH = 220;
const FALLBACK_HEIGHT = 80;

const transformSelector = (s) => s.transform;

// Tracks the on-screen pixel size of the canvas itself (not the whole
// window) via ResizeObserver, so the "visible area" rect below is
// computed from the container's actual size rather than a store field
// that may still be 0 on the very first render.
function useElementSize(ref) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return size;
}

export const PipelineMiniMap = ({ nodes, edges, wrapperRef }) => {
  const [tx, ty, zoom] = useRFStore(transformSelector);
  const { width: viewportWidth, height: viewportHeight } = useElementSize(wrapperRef);

  const rects = useMemo(
    () =>
      nodes.map((n) => ({
        id: n.id,
        x: n.positionAbsolute?.x ?? n.position.x,
        y: n.positionAbsolute?.y ?? n.position.y,
        width: n.width ?? FALLBACK_WIDTH,
        height: n.height ?? FALLBACK_HEIGHT,
      })),
    [nodes]
  );

  const byId = useMemo(() => Object.fromEntries(rects.map((r) => [r.id, r])), [rects]);

  // The visible-area rect needs to appear even with zero/one node, so its
  // bounds are folded into the same bounding box as the nodes rather than
  // being an afterthought.
  const viewportRect = useMemo(() => {
    if (!zoom || !viewportWidth || !viewportHeight) return null;
    return {
      x: -tx / zoom,
      y: -ty / zoom,
      width: viewportWidth / zoom,
      height: viewportHeight / zoom,
    };
  }, [tx, ty, zoom, viewportWidth, viewportHeight]);

  const bounds = useMemo(() => {
    const boxes = [...rects];
    if (viewportRect) boxes.push(viewportRect);
    if (boxes.length === 0) return null;
    const minX = Math.min(...boxes.map((r) => r.x)) - PAD;
    const minY = Math.min(...boxes.map((r) => r.y)) - PAD;
    const maxX = Math.max(...boxes.map((r) => r.x + r.width)) + PAD;
    const maxY = Math.max(...boxes.map((r) => r.y + r.height)) + PAD;
    return { minX, minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) };
  }, [rects, viewportRect]);

  return (
    <div
      className="react-flow__minimap"
      style={{ position: 'absolute', right: 15, bottom: 10, width: PANEL_WIDTH, height: PANEL_HEIGHT, overflow: 'hidden', zIndex: 5 }}
    >
      {bounds && (
        <svg
          viewBox={`${bounds.minX} ${bounds.minY} ${bounds.width} ${bounds.height}`}
          width="100%"
          height="100%"
          preserveAspectRatio="xMidYMid meet"
        >
          {edges.map((edge) => {
            const s = byId[edge.source];
            const t = byId[edge.target];
            if (!s || !t) return null;
            const x1 = s.x + s.width;
            const y1 = s.y + s.height / 2;
            const x2 = t.x;
            const y2 = t.y + t.height / 2;
            const midX = (x1 + x2) / 2;
            return (
              <path
                key={edge.id}
                d={`M ${x1},${y1} C ${midX},${y1} ${midX},${y2} ${x2},${y2}`}
                fill="none"
                stroke="var(--color-accent)"
                strokeWidth={Math.max(1, bounds.width / 220)}
                opacity="0.65"
              />
            );
          })}
          {rects.map((r) => (
            <rect
              key={r.id}
              x={r.x}
              y={r.y}
              width={r.width}
              height={r.height}
              rx={4}
              fill="var(--color-border-idle)"
            />
          ))}
          {viewportRect && (
            <rect
              x={viewportRect.x}
              y={viewportRect.y}
              width={viewportRect.width}
              height={viewportRect.height}
              fill="var(--color-accent-soft)"
              stroke="var(--color-accent)"
              strokeWidth={Math.max(1, bounds.width / 220)}
            />
          )}
        </svg>
      )}
    </div>
  );
};
