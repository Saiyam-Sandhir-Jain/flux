// nodes/definitions/index.js
//
// HOW TO ADD A NODE
// ------------------
// 1. Pick the category file it belongs with (io / organize / transform /
//    annotate / optimize), or start a new file the same shape for a new
//    category (e.g. security.js once a real [S]-lane backend exists for
//    Protect/Unlock/Sign/Redact — see functionality.md §6).
// 2. Add one defineNode({...}) entry. State `type`, `category` (must match
//    a CATEGORIES id in shared.js — this drives the palette tab), `shape`,
//    `label`, `icon`, `lane` ('client' for anything implementable via
//    pdf-lib/Canvas/fetch), and a `run(items, data)`.
//    `run` returns EITHER a plain array of `{type, name, blob}` items
//    (simple nodes with nothing to warn about — Merge-less, single-type
//    nodes) OR `{ items, warnings?, errors? }` (see utils/nodeRun.js) for
//    any node that dispatches by type. Prefer `mapByType`/`reduceByType`
//    from utils/nodeRun.js over hand-rolling type dispatch — it's what
//    gives every multi-type node the same warning/error behavior for free.
// 3. Nothing else changes. CanvasNode.js renders the compact card + handles
//    from the template, NodeInspector.js renders `fields` in the right
//    panel, toolbar.js groups the palette by `category`, ui.js's
//    isValidConnection enforces each handle's `cardinality`, RunButton.js's
//    executor calls `run` — all of them just map over whatever's exported
//    below.
//
// Why split into files at all: at 10+ node types one flat array is fine
// but one file becomes a scroll fest, and every new node risks a merge
// conflict with every other new node landing in the same PR. Splitting by
// category keeps each file short and keeps unrelated nodes from touching
// the same lines. The category split doubles as the palette's tabs (§2/§7
// q4 of functionality.md), so it's not just a file-organization choice —
// it's user-facing structure too.
//
// Why categories are files/arrays and not classes: see shared.js —
// `defineNode` merges a shape's baseline into a template, so a node only
// states what's distinctive about it, without inheritance's downsides.

import { ioNodes } from './io';
import { organizeNodes } from './organize';
import { transformNodes } from './transform';
import { annotateNodes } from './annotate';
import { optimizeNodes } from './optimize';
import { CATEGORIES } from './shared';

export { CATEGORIES };

export const nodeTemplates = [...ioNodes, ...organizeNodes, ...transformNodes, ...annotateNodes, ...optimizeNodes];

export const templateByType = Object.fromEntries(nodeTemplates.map((t) => [t.type, t]));

export function buildInitialNodeData(nodeId, type) {
  const template = templateByType[type];
  return {
    id: nodeId,
    nodeType: type,
    label: template?.label ?? type,
    ...(template?.defaultData ? template.defaultData(nodeId) : {}),
  };
}
