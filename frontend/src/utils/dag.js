// utils/dag.js
//
// Assumption: the assessment's required backend response shape is fixed at
// { num_nodes, num_edges, is_dag }. It doesn't include which edges form a
// cycle. To drive the "cycle edges turn amber" visual from the design brief
// without changing that contract, we re-run the same three-color DFS
// client-side (we already have the full nodes/edges) whenever the backend
// says is_dag: false, and use it purely to pick which edges to highlight.

const WHITE = 0;
const GRAY = 1;
const BLACK = 2;

// Returns a Set of edge ids that lie on a cycle (back edges + the edges
// leading into them along the current DFS stack).
export function findCycleEdgeIds(nodes, edges) {
  const adjacency = new Map(nodes.map((n) => [n.id, []]));
  for (const e of edges) {
    if (adjacency.has(e.source) && adjacency.has(e.target)) {
      adjacency.get(e.source).push({ target: e.target, edgeId: e.id });
    }
  }

  const color = new Map(nodes.map((n) => [n.id, WHITE]));
  const stackEdgeIds = [];
  const cycleEdgeIds = new Set();

  const dfs = (u) => {
    color.set(u, GRAY);
    for (const { target: v, edgeId } of adjacency.get(u) || []) {
      stackEdgeIds.push(edgeId);
      if (color.get(v) === GRAY) {
        // Back edge found. Everything currently on the stack is part of
        // (or leads into) this cycle.
        stackEdgeIds.forEach((id) => cycleEdgeIds.add(id));
      } else if (color.get(v) === WHITE) {
        dfs(v);
      }
      stackEdgeIds.pop();
    }
    color.set(u, BLACK);
  };

  for (const n of nodes) {
    if (color.get(n.id) === WHITE) dfs(n.id);
  }

  return cycleEdgeIds;
}
