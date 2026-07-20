// edges/EdgeMarkers.js
//
// Two hand-defined arrowhead markers (idle = accent, cycle = warning),
// referenced by id from FlowEdge instead of relying on React Flow's
// auto-generated per-edge marker. Two reasons:
//   1. Color: a marker built from a literal hex baked in at edge-creation
//      time can't react to the theme slider. These use var(--color-*),
//      so they repaint the instant the slider moves, and the cycle
//      marker actually switches to the warning color (not just the
//      dashed line) when a wire is flagged as part of a cycle.
//   2. Alignment: refX sits right at the tip of the arrow (not the
//      marker's bounding-box edge), so the tip lands exactly on the
//      path's endpoint and the body of the arrow trails backward along
//      the wire — away from the node — instead of overlapping it.
export const EdgeMarkers = () => (
  <svg style={{ position: 'absolute', width: 0, height: 0 }} aria-hidden="true">
    <defs>
      <marker
        id="edge-arrow-flow"
        viewBox="0 0 20 20"
        refX="16"
        refY="10"
        markerWidth="14"
        markerHeight="14"
        orient="auto"
      >
        <path
          d="M3,3 L16,10 L3,17"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </marker>
      <marker
        id="edge-arrow-cycle"
        viewBox="0 0 20 20"
        refX="16"
        refY="10"
        markerWidth="14"
        markerHeight="14"
        orient="auto"
      >
        <path
          d="M3,3 L16,10 L3,17"
          fill="none"
          stroke="var(--color-warning)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </marker>
    </defs>
  </svg>
);
