// ui.js
// Displays the drag-and-drop UI
// --------------------------------------------------

import { useState, useRef, useCallback, useMemo } from 'react';
import ReactFlow, { Controls, ControlButton, Background, BackgroundVariant } from 'reactflow';
import { useStore } from './store';
import { shallow } from 'zustand/shallow';
import { CanvasNode } from './nodes/CanvasNode';
import { FlowEdge } from './edges/FlowEdge';
import { EdgeMarkers } from './edges/EdgeMarkers';
import { PipelineMiniMap } from './components/PipelineMiniMap';
import { nodeTemplates, templateByType, buildInitialNodeData } from './nodes/nodeTemplates';
import { NodeContextMenu } from './panels/NodeContextMenu';

const gridSize = 20;
const proOptions = { hideAttribution: true };

// Connection guardrails (functionality.md §3) — checked at drag-time
// against the *current* edge list, so a rejected connection snaps back
// immediately instead of being created and only discovered wrong later.
//
// 1. A node's own output feeding its own input is never a valid pipeline
//    step (nothing meaningful can happen "before" it runs).
// 2. A target handle's `cardinality` (declared per-node in
//    nodes/definitions/*.js, default 'single' via shared.js's mapHandles)
//    caps how many edges may land on it. This is the actual fix for the
//    fan-in bug that motivated this pass: two sources feeding one 1:1 node
//    silently spliced two unrelated batches into one queue. 'single'
//    handles reject a second edge outright; Merge/Output opt in to
//    'multi' since combining many inputs is their whole job.
// Reads live store state via getState() rather than a closured selector,
// since React Flow calls this function directly (not through a re-render)
// on every drag frame — a stale `edges` closure would validate against an
// out-of-date edge list.
const isValidConnection = (connection) => {
  if (connection.source === connection.target) return false;

  const { edges, nodes } = useStore.getState();
  const targetNode = nodes.find((n) => n.id === connection.target);
  if (!targetNode) return true;

  const template = templateByType[targetNode.type];
  const handle = template?.handles?.(targetNode.id, targetNode.data)?.find(
    (h) => h.type === 'target' && h.id === connection.targetHandle
  );
  const cardinality = handle?.cardinality || 'single';
  if (cardinality === 'multi') return true;

  const alreadyConnected = edges.some((e) => e.target === connection.target && e.targetHandle === connection.targetHandle);
  return !alreadyConnected;
};

// Every node type renders through the same CanvasNode component. It looks
// up its own template by type, so this registry is just "point every type
// at the generic renderer."
const nodeTypes = Object.fromEntries(nodeTemplates.map((t) => [t.type, CanvasNode]));
const edgeTypes = { flow: FlowEdge };

const LockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
    <rect x="4" y="10" width="16" height="10" rx="1.5" />
    <path d="M7 10V7a5 5 0 0 1 10 0v3" />
  </svg>
);

const UnlockIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
    <rect x="4" y="10" width="16" height="10" rx="1.5" />
    <path d="M7 10V7a5 5 0 0 1 9.5-2.2" />
  </svg>
);

const selector = (state) => ({
  nodes: state.nodes,
  edges: state.edges,
  cycleEdgeIds: state.cycleEdgeIds,
  getNodeID: state.getNodeID,
  addNode: state.addNode,
  removeNode: state.removeNode,
  toggleNodeLock: state.toggleNodeLock,
  onNodesChange: state.onNodesChange,
  onEdgesChange: state.onEdgesChange,
  onConnect: state.onConnect,
});

export const PipelineUI = () => {
    const reactFlowWrapper = useRef(null);
    const [reactFlowInstance, setReactFlowInstance] = useState(null);
    const [contextMenu, setContextMenu] = useState(null); // {x, y, nodeId} | null
    // Controls the CANVAS (pan/zoom) only — separate from the per-node
    // lock (right-click a node -> Lock), which controls whether that
    // one node can be dragged. This is intentionally not wired to React
    // Flow's built-in nodesDraggable/nodesConnectable/elementsSelectable
    // flags, since those would also block node selection and creating
    // new connections, not just viewport movement.
    const [viewportLocked, setViewportLocked] = useState(false);
    const {
      nodes,
      edges,
      cycleEdgeIds,
      getNodeID,
      addNode,
      removeNode,
      toggleNodeLock,
      onNodesChange,
      onEdgesChange,
      onConnect
    } = useStore(selector, shallow);

    const onNodeContextMenu = useCallback((event, node) => {
      event.preventDefault();
      setContextMenu({ x: event.clientX, y: event.clientY, nodeId: node.id });
    }, []);

    // Locked nodes stay selectable/connectable (so you can still right-click
    // to unlock, or wire edges to/from them) but can't be dragged around.
    // This is enforced here rather than mutating the store's node objects.
    const styledNodes = useMemo(
      () =>
        nodes.map((node) => ({
          ...node,
          draggable: !node.data?.locked,
          deletable: !node.data?.locked,
        })),
      [nodes]
    );

    const contextNode = contextMenu ? nodes.find((n) => n.id === contextMenu.nodeId) : null;

    // Inject cycle-highlight state into edge data without touching the
    // store's edge objects themselves.
    const styledEdges = useMemo(
      () =>
        edges.map((edge) => ({
          ...edge,
          data: { ...edge.data, isCycle: cycleEdgeIds.includes(edge.id) },
        })),
      [edges, cycleEdgeIds]
    );

    const onDrop = useCallback(
        (event) => {
          event.preventDefault();
    
          const reactFlowBounds = reactFlowWrapper.current.getBoundingClientRect();
          if (event?.dataTransfer?.getData('application/reactflow')) {
            const appData = JSON.parse(event.dataTransfer.getData('application/reactflow'));
            const type = appData?.nodeType;
      
            // check if the dropped element is valid
            if (typeof type === 'undefined' || !type) {
              return;
            }
      
            const position = reactFlowInstance.project({
              x: event.clientX - reactFlowBounds.left,
              y: event.clientY - reactFlowBounds.top,
            });

            const nodeID = getNodeID(type);
            const newNode = {
              id: nodeID,
              type,
              position,
              data: buildInitialNodeData(nodeID, type),
            };
      
            addNode(newNode);
          }
        },
        [reactFlowInstance, getNodeID, addNode]
    );

    const onDragOver = useCallback((event) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
    }, []);

    return (
        <div ref={reactFlowWrapper} className="relative h-full w-full bg-canvas">
            <ReactFlow
                nodes={styledNodes}
                edges={styledEdges}
                onNodesChange={onNodesChange}
                onEdgesChange={onEdgesChange}
                onConnect={onConnect}
                isValidConnection={isValidConnection}
                onDrop={onDrop}
                onDragOver={onDragOver}
                onInit={setReactFlowInstance}
                onNodeContextMenu={onNodeContextMenu}
                onPaneClick={() => setContextMenu(null)}
                onNodeDragStart={() => setContextMenu(null)}
                onMoveStart={() => setContextMenu(null)}
                nodeTypes={nodeTypes}
                edgeTypes={edgeTypes}
                proOptions={proOptions}
                snapGrid={[gridSize, gridSize]}
                connectionLineType='bezier'
                connectionLineStyle={{ stroke: 'var(--color-accent)', strokeWidth: 1.5 }}
                defaultEdgeOptions={{ type: 'flow' }}
                panOnDrag={!viewportLocked}
                zoomOnScroll={!viewportLocked}
                zoomOnPinch={!viewportLocked}
                zoomOnDoubleClick={!viewportLocked}
            >
                <EdgeMarkers />
                <Background variant={BackgroundVariant.Dots} color="var(--color-grid-dot)" gap={gridSize} size={1} />
                <Controls showInteractive={false}>
                  <ControlButton
                    onClick={() => setViewportLocked((locked) => !locked)}
                    title={viewportLocked ? 'Unlock canvas panning/zooming' : 'Lock canvas panning/zooming'}
                    aria-label={viewportLocked ? 'Unlock canvas panning/zooming' : 'Lock canvas panning/zooming'}
                  >
                    {viewportLocked ? <LockIcon /> : <UnlockIcon />}
                  </ControlButton>
                </Controls>
                <PipelineMiniMap nodes={styledNodes} edges={edges} wrapperRef={reactFlowWrapper} />
            </ReactFlow>
            {contextMenu && (
              <NodeContextMenu
                x={contextMenu.x}
                y={contextMenu.y}
                locked={!!contextNode?.data?.locked}
                onDelete={() => removeNode(contextMenu.nodeId)}
                onToggleLock={() => toggleNodeLock(contextMenu.nodeId)}
                onClose={() => setContextMenu(null)}
              />
            )}
        </div>
    )
}
