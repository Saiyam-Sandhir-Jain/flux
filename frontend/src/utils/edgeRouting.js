// utils/edgeRouting.js
//
// Plain bezier paths (getBezierPath) are computed purely from the two
// endpoint coordinates. They have no notion of what else is on the
// canvas, so a wire can visually cut straight through, or duck under, an
// unrelated node sitting between source and target.
//
// This is a continuous repulsion-field model rather than a binary
// "detour above or below" decision: every node on the canvas exerts a
// vertical push, falling off smoothly with distance in both x and y
// (inverse-falloff, not a hard collision test). A point far from every
// obstacle gets ~0 push and the wire is a plain bezier; one passing near
// or through an obstacle gets pushed away from it, growing continuously
// as it gets closer, so there's no frame where the curve visibly "snaps"
// from one state to another the way a bounding-box on/off test would.
//
// Unlike an earlier version of this file, the push is sampled at several
// points along the *whole* source→target span, not just at the bezier's
// two control points. An obstacle sitting roughly midway between two
// nodes is closer to the curve's midpoint than to either control point,
// so checking only the control points let a wire duck under a node
// parked in the middle. Sampling the whole span and taking the strongest
// push found anywhere on it, then applying that uniformly to both
// control points, keeps the curve clear of obstacles regardless of where
// along the path they sit: it goes around, never under.
//
// Assumption: every node in this app exits from a Right-side source
// handle and enters a Left-side target handle (see nodeTemplates.js), so
// control points are always pulled outward to the right of the source and
// to the left of the target, instead of branching on sourcePosition /
// targetPosition. Wouldn't generalize to top/bottom handles as-is.
//
// Known limitation: a cubic bezier only has two control points, so this
// is still an approximation, not a true multi-obstacle path-finder. It
// works well for 1-3 nodes in the way, but won't weave a clean path
// through a dense cluster of obstacles stacked on both sides of the wire.

const PAD_X = 24; // horizontal clearance kept around an obstacle's box
const PAD_Y = 20; // vertical clearance kept around an obstacle's box
const CLEARANCE = 26; // extra buffer beyond the padded box so the wire doesn't just graze the edge
const FALLOFF_X = 90; // px beyond the box's half-width where horizontal influence hits 0
const FALLOFF_Y = 70; // px beyond the box's half-height where vertical influence hits 0
const MAX_DISPLACEMENT = 220;
const SAMPLES = 8; // points checked along the source→target span, inclusive of both ends

// Vertical repulsion felt at point (px, pyNatural) from every obstacle
// rect, summed continuously. Sized to guarantee real clearance: a point
// sitting exactly on an obstacle's vertical center gets pushed enough to
// clear the obstacle's padded box by CLEARANCE, not just a flat nudge,
// so pushes scale with how large the obstacle actually is.
//
// `biasSign` only matters as a tie-breaker for the degenerate case where
// a sample point sits exactly on an obstacle's vertical center (dy≈0, so
// the natural push direction is ambiguous). Everywhere else the sign of
// the real vertical offset decides the push direction on its own.
function repulsionAt(px, pyNatural, obstacles, biasSign) {
  let total = 0;
  for (const rect of obstacles) {
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const halfW = rect.width / 2 + PAD_X;
    const halfH = rect.height / 2 + PAD_Y;

    const dx = Math.abs(px - cx);
    if (dx > halfW + FALLOFF_X) continue;
    const horiz = dx <= halfW ? 1 : 1 - (dx - halfW) / FALLOFF_X;

    const dy = pyNatural - cy;
    const absDy = Math.abs(dy);
    if (absDy > halfH + FALLOFF_Y) continue;

    const sign = absDy < 1 ? biasSign : Math.sign(dy);
    const push =
      absDy <= halfH
        ? (halfH - absDy + CLEARANCE) * horiz
        : CLEARANCE * (1 - (absDy - halfH) / FALLOFF_Y) * horiz;

    total += sign * push;
  }
  return Math.max(-MAX_DISPLACEMENT, Math.min(MAX_DISPLACEMENT, total));
}

// Strongest push required anywhere along the natural (unrouted) straight
// line from source to target, not just at the two bezier control points,
// so an obstacle parked mid-span still gets avoided.
function strongestPush(sourceX, sourceY, targetX, targetY, obstacles, biasSign) {
  let best = 0;
  for (let i = 0; i <= SAMPLES; i++) {
    const t = i / SAMPLES;
    const px = sourceX + (targetX - sourceX) * t;
    const py = sourceY + (targetY - sourceY) * t;
    const push = repulsionAt(px, py, obstacles, biasSign);
    if (Math.abs(push) > Math.abs(best)) best = push;
  }
  return best;
}

export function buildAvoidingBezierPath({
  sourceX,
  sourceY,
  targetX,
  targetY,
  obstacles = [],
  preferredSide = null,
}) {
  const pull = Math.max(Math.abs(targetX - sourceX) * 0.35, 40);
  const cp1x = sourceX + pull;
  const cp2x = targetX - pull;

  // Only used to break dy≈0 ties; 'above' pushes up (-1), 'below' pushes
  // down (+1), and with no prior side yet we default to pushing up.
  const biasSign = preferredSide === 'below' ? 1 : -1;

  const relevant = obstacles.filter((rect) => {
    const cx = rect.x + rect.width / 2;
    const halfW = rect.width / 2 + PAD_X;
    // Keep any obstacle whose padded+falloff band overlaps the span at
    // all horizontally. Cheap pre-filter before the per-sample check.
    const spanMin = Math.min(sourceX, targetX);
    const spanMax = Math.max(sourceX, targetX);
    return cx + halfW + FALLOFF_X >= spanMin && cx - halfW - FALLOFF_X <= spanMax;
  });

  const buildPath = (cp1y, cp2y) => {
    const path = `M ${sourceX},${sourceY} C ${cp1x},${cp1y} ${cp2x},${cp2y} ${targetX},${targetY}`;
    // Exact cubic-bezier midpoint (t=0.5): 0.125·P0 + 0.375·P1 + 0.375·P2 + 0.125·P3
    const labelX = 0.125 * sourceX + 0.375 * cp1x + 0.375 * cp2x + 0.125 * targetX;
    const labelY = 0.125 * sourceY + 0.375 * cp1y + 0.375 * cp2y + 0.125 * targetY;
    return { path, labelX, labelY };
  };

  if (relevant.length === 0) {
    return { ...buildPath(sourceY, targetY), side: null };
  }

  // Uniform vertical shift, sized to whatever the single worst point along
  // the whole span needs, applied to both control points together so the
  // curve bows evenly away from the obstacle rather than kinking near one
  // end. (A cubic bezier's midpoint only reflects 75% of an equal shift
  // to both control points, so scale up slightly to make sure the point
  // that actually needed the push still clears it after the shift.)
  const push = strongestPush(sourceX, sourceY, targetX, targetY, relevant, biasSign);
  const shift = push === 0 ? 0 : push * 1.3;
  // Split the shift unevenly instead of applying it equally to both
  // control points. A control point right next to its endpoint sets the
  // tangent there (the direction the curve leaves/enters that point);
  // shifting cp2 by the full amount tilts the final approach into the
  // target at an angle, so the arrowhead (drawn along that tangent)
  // ends up partly rotated into the node's bounding box and gets
  // covered by the opaque card sitting above the edge layer. Keeping
  // cp2 close to targetY makes the curve flatten out to ~horizontal
  // right before the port, so the arrow lands straight-on; cp1 takes
  // the extra share to keep the same overall clearance around obstacles.
  const cp1y = sourceY + shift * 1.15;
  const cp2y = targetY + shift * 0.3;

  const side = shift === 0 ? preferredSide : shift < 0 ? 'above' : 'below';

  return { ...buildPath(cp1y, cp2y), side };
}
