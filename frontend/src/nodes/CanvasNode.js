// nodes/CanvasNode.js
//
// One component still handles every node type, but it now renders one of
// four n8n-inspired shapes depending on the template's `shape`:
//   'trigger' – pill-shaped, output-only, ringed in its accent color
//               (the flow's starting point, Input)
//   'round'   – small circular icon badge, label + subtitle below it,
//               for simple single-purpose nodes, mirrors n8n's
//               tool/credential sub-nodes
//   'card'    – rounded rectangle with an icon badge + label/subtitle row,
//               for nodes with richer config or more handles (LLM, Text,
//               Filter, Math, Conditional), mirrors n8n's action nodes
//   'capsule' – horizontally-elongated stadium/pill card (rounded-full
//               instead of rounded-md), same icon-badge + label/subtitle
//               row as 'card', used for Timer, Function, API Call
//
// 'card' and 'capsule' share the same JSX (they're identical besides
// border-radius + horizontal padding) rather than duplicating markup.
//
// Deletion is via right-click (see ui.js's onNodeContextMenu) rather than
// a button living on the card, so the shapes stay clean the way n8n's do.

import { useEffect, useRef, useState } from 'react';
import { Handle, Position, useUpdateNodeInternals } from 'reactflow';
import { useStore } from '../store';
import { animate } from '../utils/motion';
import { templateByType } from './nodeTemplates';
import { IconLock } from './icons';

const ACCENT_BADGE_BG = {
  accent: 'bg-accent',
  warning: 'bg-warning',
  success: 'bg-success',
  slate: 'bg-ink-muted',
};

const HEADER_HEIGHT = 48;
const HANDLE_SPACING = 22;
const ROUND_DIAMETER = 60;
const TRIGGER_DIAMETER = 64;
const COMPACT_WIDTH = 100;

const useRenameableLabel = (id, data, template, updateNodeField) => {
  const [isEditing, setIsEditing] = useState(false);
  const label = data?.label ?? template.label;
  const [draft, setDraft] = useState(label);

  const commit = () => {
    setIsEditing(false);
    const trimmed = draft.trim();
    updateNodeField(id, 'label', trimmed.length > 0 ? trimmed : template.label);
  };

  const startEditing = () => {
    setDraft(label);
    setIsEditing(true);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter') commit();
    if (e.key === 'Escape') {
      setDraft(label);
      setIsEditing(false);
    }
  };

  return { label, isEditing, draft, setDraft, commit, startEditing, onKeyDown };
};

// Small visible text tag rendered next to a handle when the handle has a
// `label` (Filter's pass/fail, Conditional's true/false, LLM's
// system/prompt/response). The native `title` attribute on <Handle> only
// shows on hover. This tag is always visible. Positioned absolutely
// against whichever side the handle sits on; the parent needs `relative`.
const HandleLabel = ({ h }) =>
  h.label ? (
    <span
      style={{
        top: `${h.offsetPercent ?? 50}%`,
        ...(h.position === Position.Left
          ? { right: 'calc(100% + 6px)' }
          : { left: 'calc(100% + 6px)' }),
      }}
      className="pointer-events-none absolute -translate-y-1/2 whitespace-nowrap font-mono text-[9px] text-ink-muted"
    >
      {h.label}
    </span>
  ) : null;

// Small badge pinned to the top-right corner of a locked node. Signals
// at a glance (without needing to right-click) that dragging/renaming/
// field edits are disabled until it's unlocked again.
const LockBadge = () => (
  <div
    title="Locked. Right-click to unlock"
    className="pointer-events-none absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center
      justify-center rounded-full border border-border-idle bg-surface text-ink-muted shadow-node"
  >
    <IconLock className="h-2 w-2" />
  </div>
);

export const CanvasNode = ({ id, data, type, selected }) => {
  const template = templateByType[type];
  const updateNodeField = useStore((s) => s.updateNodeField);
  const rootRef = useRef(null);
  const initialSize = useRef(null);
  const prevSize = useRef(null);

  const locked = !!data?.locked;
  const rename = useRenameableLabel(id, data, template ?? { label: type }, updateNodeField);
  const handles = template?.handles ? template.handles(id, data) : [];
  const handleSignature = handles.map((h) => `${h.id}:${h.position}:${h.offsetPercent ?? 50}`).join('|');

  let size;
  if (template?.useSize) {
    size = template.useSize(data);
  } else if (template?.shape === 'round' || template?.shape === 'trigger') {
    const diameter = template.shape === 'trigger' ? TRIGGER_DIAMETER : ROUND_DIAMETER;
    size = { width: COMPACT_WIDTH, height: diameter + 40 };
  } else {
    const leftCount = handles.filter((h) => h.position === Position.Left).length;
    const rightCount = handles.filter((h) => h.position === Position.Right).length;
    const maxHandles = Math.max(leftCount, rightCount, 1);
    size = { width: template?.width ?? 220, height: HEADER_HEIGHT + (maxHandles - 1) * HANDLE_SPACING };
  }

  if (initialSize.current === null) {
    initialSize.current = size;
    prevSize.current = size;
  }

  // React Flow measures each Handle's on-screen position once and caches
  // it; it only re-measures on its own when a node's outer width/height
  // changes. Nodes whose handles change shape without that (Text adds/
  // moves/removes a target handle per unique {{variable}}, at a fixed
  // node width) leave edges pointing at wherever the handle used to be,
  // not where it now renders — this call is what tells React Flow to
  // re-measure. Depends on handleSignature (not `handles`, a new array
  // every render) so it only fires when a handle's id/position/offset
  // actually changes, plus size so a height-only resize (e.g. the text
  // card growing) also triggers a re-measure.
  const updateNodeInternals = useUpdateNodeInternals();
  useEffect(() => {
    updateNodeInternals(id);
  }, [id, handleSignature, size.width, size.height, updateNodeInternals]);

  // The two effects below tween width/height/scale directly on the DOM
  // via anime.js, outside of React's render cycle. The updateNodeInternals
  // call above fires the instant these effects are scheduled — i.e.
  // *before* anime.js has actually moved anything — so React Flow caches
  // each handle's pre-animation position. That cache is what live
  // in-progress connection lines are drawn from, so until something else
  // happens to force a re-measure, dragging a wire off a recently
  // mounted/resized node starts from that stale, settled-in-the-wrong-
  // place position, even though the node has visually already animated
  // to its final size. (A completed edge doesn't show this: FlowEdge/
  // edgeRouting.js recompute their path from live coordinates on every
  // render, not from this cache.) Re-measuring again in each animation's
  // `complete` callback keeps the cache in sync with what's actually on
  // screen once the tween settles.
  useEffect(() => {
    if (!rootRef.current) return;
    animate({
      targets: rootRef.current,
      scale: [0.92, 1],
      opacity: [0, 1],
      duration: 150,
      easing: 'easeOutQuad',
      complete: () => updateNodeInternals(id),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const prev = prevSize.current;
    if (prev.width === size.width && prev.height === size.height) return;
    const targets = { width: size.width };
    if (size.height !== undefined) targets.height = size.height;
    animate({
      targets: el,
      ...targets,
      duration: 180,
      easing: 'easeOutQuad',
      complete: () => updateNodeInternals(id),
    });
    prevSize.current = size;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.width, size.height, id, updateNodeInternals]);

  if (!template) return null;

  const subtitle = template.subtitle ? template.subtitle(data) : null;
  const Icon = template.icon;
  const badgeBg = ACCENT_BADGE_BG[template.accent] || ACCENT_BADGE_BG.accent;

  const labelBlock = (center) => rename.isEditing ? (
    <input
      autoFocus
      value={rename.draft}
      onChange={(e) => rename.setDraft(e.target.value)}
      onBlur={rename.commit}
      onKeyDown={rename.onKeyDown}
      onClick={(e) => e.stopPropagation()}
      className={`nodrag w-full rounded-sm border border-accent bg-canvas px-1 text-xs font-title text-ink outline-none ${center ? 'text-center' : ''}`}
    />
  ) : (
    <span
      onDoubleClick={locked ? undefined : rename.startEditing}
      title={locked ? 'Locked. Right-click to unlock before renaming' : 'Double-click to rename'}
      className="block truncate text-xs font-medium font-title leading-tight text-ink"
    >
      {rename.label}
    </span>
  );

  // --- 'round' and 'trigger': icon badge, label/subtitle below it -------
  if (template.shape === 'round' || template.shape === 'trigger') {
    const diameter = template.shape === 'trigger' ? TRIGGER_DIAMETER : ROUND_DIAMETER;
    const iconBoxSize = diameter - 20;

    return (
      <div ref={rootRef} style={{ width: initialSize.current.width }} className="flex flex-col items-center gap-1.5">
        <div
          className={`relative flex shrink-0 items-center justify-center rounded-full border-2 bg-surface shadow-node
            transition-colors duration-150
            ${selected ? 'border-accent' : 'border-border-idle hover:border-[var(--color-border-hover)]'}`}
          style={{ width: diameter, height: diameter }}
        >
          {handles.map((h) => (
            <Handle key={h.id} type={h.type} position={h.position} id={h.id} title={h.label} />
          ))}
          {handles.map((h) => (
            <HandleLabel key={`${h.id}-label`} h={h} />
          ))}
          <div className={`flex items-center justify-center rounded-full ${badgeBg}`} style={{ width: iconBoxSize, height: iconBoxSize }}>
            {Icon && <Icon className="h-3 w-3 text-canvas" />}
          </div>
          {locked && <LockBadge />}
        </div>
        <div className="w-full text-center">
          {labelBlock(template.shape !== 'card')}
          {subtitle && <span className="block truncate font-mono text-[9px] text-ink-muted">{subtitle}</span>}
        </div>
      </div>
    );
  }

  // --- 'card' and 'capsule': icon badge + label/subtitle row ------------
  // Identical besides border-radius and horizontal padding, so they share
  // this single render path instead of duplicating markup.
  const isCapsule = template.shape === 'capsule';
  const hasBody = !!template.Body;

  return (
    <div
      ref={rootRef}
      style={{
        width: initialSize.current.width,
        ...(initialSize.current.height ? { height: initialSize.current.height } : {}),
      }}
      className={`relative flex flex-col border bg-surface shadow-node transition-colors duration-150
        ${isCapsule ? 'rounded-full' : 'rounded-md'}
        ${selected ? 'border-accent' : 'border-border-idle hover:border-[var(--color-border-hover)]'}`}
    >
      {handles.map((h) => (
        <Handle key={h.id} type={h.type} position={h.position} id={h.id} style={{ top: `${h.offsetPercent ?? 50}%` }} title={h.label} />
      ))}
      {handles.map((h) => (
        <HandleLabel key={`${h.id}-label`} h={h} />
      ))}
      {locked && <LockBadge />}

      {/* overflow-hidden lives here (not on the outer shape above) so it
          only clips this node's own text/Body content into the rounded
          corners. The Handles and LockBadge above are deliberately
          rendered outside this wrapper, as direct children of the
          unclipped outer shape, since both are meant to sit half outside
          the node's border — clipping them here would cut them in half. */}
      <div className={`flex min-h-0 flex-1 flex-col overflow-hidden ${isCapsule ? 'rounded-full' : 'rounded-md'}`}>
        {/* Nodes with no Body (most of them) can end up taller than this row's
            own content needs, since card height is driven by handle count
            (see the size calc above) rather than the header's natural
            height. Without a Body to fill that leftover space, `flex-1` here
            (instead of `shrink-0`) makes the row itself grow to fill the
            card, and its own `items-center` then centers the icon/label
            vertically within that full height, left-aligned as normal, so
            content never ends up pinned to the top or bottom with dead
            space on one side. Nodes with a Body (Text) keep the header at
            its natural height instead, since the Body fills the rest. */}
        <div
          className={`flex items-center gap-2.5 py-2.5 ${hasBody ? 'shrink-0' : 'flex-1'} ${isCapsule ? 'px-3.5' : 'px-2.5'}`}
        >
          <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md ${badgeBg}`}>
            {Icon && <Icon className="h-3.5 w-3.5 text-canvas" />}
          </div>
          <div className="min-w-0 flex-1">
            {labelBlock(template.shape !== 'card')}
            {subtitle && <span className="block truncate font-mono text-[10px] leading-tight text-ink-muted">{subtitle}</span>}
          </div>
        </div>

        {hasBody && (
          <>
            <div className="shrink-0 border-t border-border-idle" />
            <div className="min-h-0 flex-1">
              <template.Body id={id} data={data} height={size.height} />
            </div>
          </>
        )}
      </div>
    </div>
  );
};
