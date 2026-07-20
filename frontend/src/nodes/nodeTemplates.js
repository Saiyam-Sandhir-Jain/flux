// nodes/nodeTemplates.js
//
// Public entry point — re-exports the assembled template array from
// nodes/definitions/ so every existing `import ... from './nodeTemplates'`
// (ui.js, toolbar.js, CanvasNode.js, NodeInspector.js) keeps working
// untouched. The actual per-category definitions and the "how to add a
// node" writeup live in nodes/definitions/index.js.

export { nodeTemplates, templateByType, buildInitialNodeData, CATEGORIES } from './definitions';
