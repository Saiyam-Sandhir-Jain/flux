// panels/NodeContextMenu.js

import { IconLock, IconTrash } from '../nodes/icons';

export const NodeContextMenu = ({ x, y, locked, onDelete, onToggleLock, onClose }) => (
  <div
    className="fixed inset-0 z-40"
    onClick={onClose}
    onContextMenu={(e) => {
      e.preventDefault();
      onClose();
    }}
  >
    <div
      style={{ position: 'fixed', left: x, top: y }}
      className="z-50 w-40 overflow-hidden rounded border border-border-idle bg-surface shadow-panel"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        onClick={() => {
          onToggleLock();
          onClose();
        }}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs text-ink transition-colors duration-150 hover:bg-canvas"
      >
        <IconLock className="h-3 w-3 shrink-0 text-ink-muted" />
        {locked ? 'Unlock node' : 'Lock node'}
      </button>
      <div className="border-t border-border-idle" />
      <button
        disabled={locked}
        onClick={() => {
          if (locked) return;
          onDelete();
          onClose();
        }}
        title={locked ? 'Unlock the node before deleting it' : undefined}
        className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs transition-colors duration-150
          disabled:cursor-not-allowed disabled:text-ink-muted/50
          text-ink hover:bg-error-soft hover:text-error disabled:hover:bg-transparent disabled:hover:text-ink-muted/50"
      >
        <IconTrash className="h-3 w-3 shrink-0" />
        Delete node
      </button>
    </div>
  </div>
);
