// store.js

import { create } from "zustand";
import {
    addEdge,
    applyNodeChanges,
    applyEdgeChanges,
  } from 'reactflow';
import { findCycleEdgeIds } from './utils/dag';

export const useStore = create((set, get) => ({
    nodes: [],
    edges: [],
    cycleEdgeIds: [],
    // Pipeline-check result/error live here, not local state in SubmitButton,
    // so the toast can be rendered from inside `main` in App.js. That is
    // what lets it sit inside the canvas column and naturally never cover
    // the inspector, instead of both living in the same header component.
    submitResult: null,
    submitError: '',
    setSubmitResult: (result) => set({ submitResult: result, submitError: '' }),
    setSubmitError: (message) => set({ submitError: message, submitResult: null }),
    clearSubmitResult: () => set({ submitResult: null }),
    clearSubmitError: () => set({ submitError: '' }),
    // Pipeline-run state, same shape/reasoning as submitResult/submitError
    // above: lives in the store so ExecutionToast can render it from
    // inside `main` in App.js without prop drilling from RunButton.
    executionStatus: 'idle', // 'idle' | 'running' | 'done' | 'error'
    executionError: '',
    nodeExecutionState: {}, // nodeId -> { status, count?, error? }
    setExecutionRunning: () => set({ executionStatus: 'running', executionError: '', nodeExecutionState: {} }),
    setNodeExecutionState: (nodeId, patch) =>
      set((state) => ({
        nodeExecutionState: { ...state.nodeExecutionState, [nodeId]: { ...state.nodeExecutionState[nodeId], ...patch } },
      })),
    setExecutionDone: () => set({ executionStatus: 'done' }),
    setExecutionError: (message) => set({ executionStatus: 'error', executionError: message }),
    clearExecution: () => set({ executionStatus: 'idle', executionError: '', nodeExecutionState: {} }),
    getNodeID: (type) => {
        const newIDs = {...get().nodeIDs};
        if (newIDs[type] === undefined) {
            newIDs[type] = 0;
        }
        newIDs[type] += 1;
        set({nodeIDs: newIDs});
        return `${type}-${newIDs[type]}`;
    },
    addNode: (node) => {
        set({
            nodes: [...get().nodes, node]
        });
    },
    onNodesChange: (changes) => {
      set({
        nodes: applyNodeChanges(changes, get().nodes),
      });
    },
    onEdgesChange: (changes) => {
      set({
        edges: applyEdgeChanges(changes, get().edges),
      });
    },
    onConnect: (connection) => {
      set({
        edges: addEdge({...connection, type: 'flow'}, get().edges),
      });
    },
    markCycleEdges: (nodes, edges) => {
      set({ cycleEdgeIds: Array.from(findCycleEdgeIds(nodes, edges)) });
    },
    clearCycleEdges: () => {
      set({ cycleEdgeIds: [] });
    },
    removeEdge: (edgeId) => {
      set({ edges: get().edges.filter((e) => e.id !== edgeId) });
    },
    removeNode: (nodeId) => {
      set({
        nodes: get().nodes.filter((n) => n.id !== nodeId),
        edges: get().edges.filter((e) => e.source !== nodeId && e.target !== nodeId),
        cycleEdgeIds: [], // stale once the graph shape changes; re-derived on next submit
      });
    },
    toggleNodeLock: (nodeId) => {
      set({
        nodes: get().nodes.map((node) =>
          node.id === nodeId
            ? { ...node, data: { ...node.data, locked: !node.data?.locked } }
            : node
        ),
      });
    },
    updateNodeField: (nodeId, fieldName, fieldValue) => {
      set({
        nodes: get().nodes.map((node) => {
          if (node.id === nodeId && !node.data?.locked) {
            node.data = { ...node.data, [fieldName]: fieldValue };
          }
  
          return node;
        }),
      });
    },
  }));
