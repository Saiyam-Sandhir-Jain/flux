// draggableNode.js

export const DraggableNode = ({ type, label, icon: Icon }) => {
    const onDragStart = (event, nodeType) => {
      const appData = { nodeType }
      event.target.style.cursor = 'grabbing';
      event.dataTransfer.setData('application/reactflow', JSON.stringify(appData));
      event.dataTransfer.effectAllowed = 'move';
    };

    return (
      <div
        className="flex cursor-grab select-none items-center gap-2 rounded px-2 py-2
          font-mono text-xs text-ink transition-colors duration-150 hover:bg-surface-hover
          active:cursor-grabbing"
        onDragStart={(event) => onDragStart(event, type)}
        onDragEnd={(event) => (event.target.style.cursor = 'grab')}
        draggable
      >
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-sm
            border border-border-idle bg-canvas text-ink-muted">
            {Icon && <Icon className="h-3.5 w-3.5" />}
          </span>
          {label}
      </div>
    );
  };
