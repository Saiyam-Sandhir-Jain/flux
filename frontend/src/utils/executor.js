// utils/executor.js
//
// Client-side execution engine. Runs the same graph shape the backend
// already validates in main.py's /pipelines/parse (nodes/edges), via a
// textbook Kahn's-algorithm topological sort — not a new library, this
// is deliberately the same size/shape as dag.js's DFS.
//
// Batch model: every edge conceptually carries an array of items. A node
// with multiple incoming edges just concatenates all of them before
// running — that's what lets one Merge PDF node accept N upstream
// sources without any special "batch" plumbing.
//
// Deferred (see flux-pipeline-prompt.md): this runs on the main thread,
// not in a Web Worker pool. Fine for the vertical slice; a 5,000-file
// batch would need OffscreenCanvas + worker plumbing this pass doesn't
// build.
import { templateByType } from '../nodes/nodeTemplates';

export function topoSort(nodes, edges) {
  const inDegree = new Map(nodes.map((n) => [n.id, 0]));
  const adjacency = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    if (adjacency.has(e.source) && inDegree.has(e.target)) {
      adjacency.get(e.source).push(e);
      inDegree.set(e.target, inDegree.get(e.target) + 1);
    }
  }

  const queue = nodes.filter((n) => inDegree.get(n.id) === 0).map((n) => n.id);
  const order = [];
  while (queue.length) {
    const id = queue.shift();
    order.push(id);
    for (const e of adjacency.get(id)) {
      inDegree.set(e.target, inDegree.get(e.target) - 1);
      if (inDegree.get(e.target) === 0) queue.push(e.target);
    }
  }

  if (order.length !== nodes.length) {
    throw new Error('Pipeline has a cycle — fix it before running (see the amber edges).');
  }
  return order;
}

// Executes nodes in topo order. `onNodeUpdate(nodeId, patch)` is called
// with { status: 'running' | 'done' | 'error' | 'skipped', count?, error? }
// so the UI (see execution/RunButton.js + components/ExecutionToast.js)
// can show live per-node progress, reusing the store's submitResult/
// submitError pattern rather than a second state shape.
export async function runPipeline(nodes, edges, { onNodeUpdate } = {}) {
  const order = topoSort(nodes, edges);
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const outputByNodeId = new Map();

  for (const nodeId of order) {
    const node = nodeById.get(nodeId);
    const template = templateByType[node.type];
    if (!template) continue;

    const inputItems = edges
      .filter((e) => e.target === nodeId)
      .flatMap((e) => outputByNodeId.get(e.source) || []);

    // Nodes with no client-lane `run` (control/utility nodes not yet
    // wired into the executor, or [S]-lane nodes deferred past this
    // slice) pass their batch straight through so downstream client
    // nodes still work.
    if (template.lane !== 'client' || !template.run) {
      outputByNodeId.set(nodeId, inputItems);
      onNodeUpdate?.(nodeId, { status: 'skipped' });
      continue;
    }

    onNodeUpdate?.(nodeId, { status: 'running' });
    try {
      const raw = (await template.run(inputItems, node.data)) || [];
      // A node's run() returns either a plain items array, or
      // { items, warnings?, errors? } from utils/nodeRun.js's helpers.
      // Normalize once here rather than in every node.
      const { items: result, warnings = [], errors = [] } = Array.isArray(raw) ? { items: raw } : raw;
      outputByNodeId.set(nodeId, result);
      // Per-item warnings/errors (unsupported type, a corrupt file within
      // an otherwise-fine batch) are surfaced on the node's status but do
      // NOT stop the pipeline — only a thrown exception from run() itself
      // does that (caught below). See utils/nodeRun.js for the full
      // warning-vs-error policy this reflects.
      onNodeUpdate?.(nodeId, { status: 'done', count: result.length, warnings, errors });
    } catch (err) {
      onNodeUpdate?.(nodeId, { status: 'error', error: err.message || String(err) });
      throw err;
    }
  }

  return outputByNodeId;
}
