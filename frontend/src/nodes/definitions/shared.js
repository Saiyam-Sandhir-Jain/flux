// nodes/definitions/shared.js
//
// Small pieces every category file below composes with, instead of
// extending a base class. See nodes/definitions/index.js for the full
// "how do I add a node" writeup.
import { Position } from 'reactflow';

// Category-level baseline: every node inherits its shape's usual width/
// accent, and only states one when it genuinely differs. This is
// "classify nodes, override only what's distinctive" applied as plain
// object merging rather than a class hierarchy — a node that's an
// outlier just overrides a field or two inline, it never has to become
// a "category of its own" the way a one-off subclass would.
export const categoryDefaults = {
  trigger: { width: 220, accent: 'accent' },
  round: { width: 220, accent: 'success' },
  card: { width: 220, accent: 'accent' },
  capsule: { width: 220, accent: 'slate' },
};

export const defineNode = (template) => ({ ...categoryDefaults[template.shape], ...template });

// Palette tabs (functionality.md §2 / §7 q4) — the order here is the tab
// order. A node states which one it belongs in via `category: '<id>'`.
export const CATEGORIES = [
  { id: 'io', label: 'Input/Output' },
  { id: 'organize', label: 'Organize' },
  { id: 'transform', label: 'Transform' },
  { id: 'annotate', label: 'Annotate' },
  { id: 'optimize', label: 'Optimize' },
];

// Standard target+source handle pair for a "map" node (one coherent batch
// in, transformed batch out). `cardinality: 'single'` on the target is the
// actual fix for the fan-in bug in the original graph (functionality.md
// §3): two edges landing on the same map node's input would silently
// splice two unrelated batches into one queue. Nodes whose whole job is
// combining several inputs (Merge, Output) declare their own handles with
// `cardinality: 'multi'` instead of using this helper.
export const mapHandles = (id) => [
  { type: 'target', position: Position.Left, id: `${id}-input`, itemType: 'file', cardinality: 'single' },
  { type: 'source', position: Position.Right, id: `${id}-output`, itemType: 'file', cardinality: 'multi' },
];
