// panels/NodeInspector.js

import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { shallow } from 'zustand/shallow';
import { templateByType } from '../nodes/nodeTemplates';
import { animate } from '../utils/motion';

const selector = (state) => ({
  nodes: state.nodes,
  updateNodeField: state.updateNodeField,
});

const PANEL_WIDTH = 288; // w-72

const fieldClasses =
  'w-full rounded-sm border border-border-idle bg-canvas px-2 py-1.5 text-xs text-ink ' +
  'outline-none transition-colors duration-150 focus:border-accent hover:border-[var(--color-border-hover)] ' +
  'disabled:cursor-not-allowed disabled:opacity-60';

export const NodeInspector = () => {
  const { nodes, updateNodeField } = useStore(selector, shallow);
  const selectedNode = nodes.find((n) => n.selected);

  // Keep rendering the last-selected node's fields while the panel slides
  // shut, instead of the content disappearing mid-animation.
  const [displayNode, setDisplayNode] = useState(selectedNode ?? null);
  useEffect(() => {
    if (selectedNode) setDisplayNode(selectedNode);
  }, [selectedNode]);

  const asideRef = useRef(null);
  const wasOpenRef = useRef(!!selectedNode);

  useEffect(() => {
    const el = asideRef.current;
    if (!el) return;
    const isOpen = !!selectedNode;
    if (isOpen === wasOpenRef.current) return;
    animate({
      targets: el,
      width: isOpen ? [0, PANEL_WIDTH] : [PANEL_WIDTH, 0],
      opacity: isOpen ? [0, 1] : [1, 0],
      duration: 200,
      easing: 'easeOutQuad',
    });
    wasOpenRef.current = isOpen;
  }, [selectedNode]);

  return (
    <aside
      ref={asideRef}
      style={{ width: selectedNode ? PANEL_WIDTH : 0 }}
      className={`flex shrink-0 flex-col overflow-hidden bg-surface transition-colors duration-150 ${
        selectedNode ? 'border-l border-border-idle' : ''
      }`}
    >
      <div className="w-72 shrink-0">
        <div className="border-b border-border-idle px-4 py-3">
          <span className="text-xs font-medium font-mono uppercase tracking-wide text-ink-muted">Inspector</span>
        </div>
        {displayNode && <NodeFields node={displayNode} updateNodeField={updateNodeField} />}
      </div>
    </aside>
  );
};

const NodeFields = ({ node, updateNodeField }) => {
  const template = templateByType[node.type];
  if (!template) return null;

  const locked = !!node.data?.locked;

  return (
    <div className="flex flex-col gap-4 px-4 py-4">
      <div>
        <div className="mb-1 flex items-center gap-2">
          <span className="text-[10px] uppercase tracking-wide text-ink-muted">{template.label}</span>
          <span className="font-mono text-[10px] text-ink-muted">{node.id}</span>
          {locked && (
            <span className="rounded-sm bg-canvas px-1.5 py-0.5 text-[9px] uppercase tracking-wide text-ink-muted">
              Locked
            </span>
          )}
        </div>
        <label className="flex flex-col gap-1">
          <span className="text-[10px] font-mono uppercase tracking-wide text-ink-muted">Label</span>
          <input
            className={fieldClasses}
            disabled={locked}
            value={node.data?.label ?? template.label}
            onChange={(e) => updateNodeField(node.id, 'label', e.target.value)}
          />
        </label>
      </div>

      {template.fields
        .filter((field) => !field.showIf || field.showIf(node.data))
        .map((field) => (
        <label key={field.id} className="flex flex-col gap-1">
          <span className="text-[10px] font-mono uppercase tracking-wide text-ink-muted">{field.label}</span>
          {field.type === 'file' ? (
            <input
              type="file"
              multiple={field.multiple}
              disabled={locked}
              className={fieldClasses}
              onChange={(e) => updateNodeField(node.id, field.id, Array.from(e.target.files || []))}
            />
          ) : field.type === 'folder' ? (
            // webkitdirectory isn't a real DOM prop, but React passes
            // unrecognized lowercase attributes straight through, which is
            // exactly what turns a plain file input into a folder picker
            // in Chromium/Firefox. No library needed for this.
            <input
              type="file"
              webkitdirectory=""
              directory=""
              multiple
              disabled={locked}
              className={fieldClasses}
              onChange={(e) => updateNodeField(node.id, field.id, Array.from(e.target.files || []))}
            />
          ) : field.type === 'select' ? (
            <select
              className={fieldClasses}
              disabled={locked}
              value={node.data?.[field.id] ?? ''}
              onChange={(e) => updateNodeField(node.id, field.id, e.target.value)}
            >
              {(field.options || []).map((opt) => {
                // Options are either a plain string, or { value, label,
                // disabled } for cases like Input's deferred FTP/SSH/Web
                // Scrape modes — listed so the full target catalog is
                // visible, but not selectable until a backend exists.
                const value = typeof opt === 'string' ? opt : opt.value;
                const label = typeof opt === 'string' ? opt : opt.label ?? opt.value;
                const disabled = typeof opt === 'object' && !!opt.disabled;
                return (
                  <option key={value} value={value} disabled={disabled}>
                    {label}
                  </option>
                );
              })}
            </select>
          ) : field.type === 'code' ? (
            <textarea
              rows={5}
              disabled={locked}
              className={`${fieldClasses} resize-none font-mono`}
              value={node.data?.[field.id] ?? ''}
              placeholder={field.placeholder}
              onChange={(e) => updateNodeField(node.id, field.id, e.target.value)}
            />
          ) : (
            <input
              className={`${fieldClasses} ${field.monospace ? 'font-mono' : ''}`}
              disabled={locked}
              value={node.data?.[field.id] ?? ''}
              placeholder={field.placeholder}
              onChange={(e) => updateNodeField(node.id, field.id, e.target.value)}
            />
          )}
          {field.hint && <span className="text-[10px] text-ink-muted">{field.hint}</span>}
        </label>
      ))}

      {template.fields.length === 0 && template.Body && (
        <p className="text-xs text-ink-muted">Edit this node's content directly on its canvas card.</p>
      )}
      {template.fields.length === 0 && !template.Body && (
        <p className="text-xs text-ink-muted">This node has no configurable fields.</p>
      )}
    </div>
  );
};
