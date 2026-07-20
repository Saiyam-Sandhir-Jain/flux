// toolbar.js
// Left-hand node palette, a persistent panel (Figma's Assets-panel
// pattern) rather than a floating strip, built directly off nodeTemplates
// so a new node type automatically appears here with zero extra code
// beyond picking its `category`.
//
// Rendered as stacked sections (one per category, functionality.md §2/§7
// q4) rather than tabs — every node stays visible and scannable at once
// instead of being hidden behind a click, which matters more here since
// the whole catalog is only 11 nodes across 5 categories.

import { DraggableNode } from './draggableNode';
import { nodeTemplates, CATEGORIES } from './nodes/nodeTemplates';

export const PipelineToolbar = () => {
    return (
        <aside className="flex w-56 shrink-0 flex-col border-r border-border-idle bg-surface">
            <div className="border-b border-border-idle px-4 py-3">
                <span className="text-xs font-medium font-mono uppercase tracking-wide text-ink-muted">Nodes</span>
            </div>
            <div className="flex flex-col overflow-y-auto p-2">
                {CATEGORIES.map((cat) => {
                    const templates = nodeTemplates.filter((t) => t.category === cat.id);
                    if (templates.length === 0) return null;
                    return (
                        <div
                            key={cat.id}
                            className={`flex flex-col gap-1 py-1.5 ${cat.id !== CATEGORIES[0].id ? 'border-t border-border-idle' : ''}`}
                        >
                            <span className="px-2 pb-0.5 pt-1 font-mono text-[9px] uppercase tracking-wide text-ink-muted">
                                {cat.label}
                            </span>
                            {templates.map((template) => (
                                <DraggableNode key={template.type} type={template.type} label={template.label} icon={template.icon} />
                            ))}
                        </div>
                    );
                })}
            </div>
            <div className="mt-auto border-t border-border-idle px-3 py-2.5 text-center">
                <span className="text-[11px] text-ink-muted">
                    Made with <span aria-label="love">❤️</span> by{' '}
                    <a
                        href="https://portfolio-website-delta-lilac-49.vercel.app/"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-ink underline decoration-border-hover underline-offset-2 hover:text-accent"
                    >
                        Saiyam Jain
                    </a>
                </span>
            </div>
        </aside>
    );
};
