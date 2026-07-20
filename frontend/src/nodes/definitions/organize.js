// nodes/definitions/organize.js — document-structure nodes: Merge, Split, Pages.
import { PDFDocument } from 'pdf-lib';
import { defineNode, mapHandles } from './shared';
import { detectItemType } from '../../utils/detectType';
import { mapByType } from '../../utils/nodeRun';
import { parsePageRange } from '../../utils/pageRange';
import { IconPdfMerge, IconPdfSplit, IconPdfExtract } from '../icons';
import { Position } from 'reactflow';

const baseName = (name) => (name || 'document').replace(/\.pdf$/i, '');

export const organizeNodes = [
  defineNode({
    type: 'merge',
    category: 'organize',
    shape: 'card',
    label: 'Merge',
    icon: IconPdfMerge,
    lane: 'client',
    defaultData: () => ({ outputName: 'merged.pdf' }),
    fields: [{ id: 'outputName', label: 'Output name', type: 'text', monospace: true }],
    subtitle: () => 'combines all inputs, in order',
    // Its entire job is combining many things into one — the intentional,
    // opt-in version of what mapHandles blocks by default elsewhere.
    handles: (id) => [
      { type: 'target', position: Position.Left, id: `${id}-input`, itemType: 'file', cardinality: 'multi' },
      { type: 'source', position: Position.Right, id: `${id}-output`, itemType: 'file', cardinality: 'multi' },
    ],
    // Reduce shape, sequential by construction (page order must equal
    // input/edge order) — a PDF contributes its pages as-is, an image
    // becomes one full-bleed page. Anything else can't become PDF pages,
    // so it's skipped with a warning rather than aborting the whole merge.
    run: async (items, data) => {
      const merged = await PDFDocument.create();
      const warnings = [];
      const errors = [];
      for (const item of items) {
        const type = detectItemType(item);
        try {
          if (type === 'pdf') {
            const src = await PDFDocument.load(await item.blob.arrayBuffer());
            const pages = await merged.copyPages(src, src.getPageIndices());
            pages.forEach((page) => merged.addPage(page));
          } else if (type === 'image') {
            const bytes = await item.blob.arrayBuffer();
            const isPng = (item.blob.type || item.name || '').toLowerCase().includes('png');
            const image = isPng ? await merged.embedPng(bytes) : await merged.embedJpg(bytes);
            const page = merged.addPage([image.width, image.height]);
            page.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
          } else {
            warnings.push(`"${item.name}": type "${type}" can't become PDF pages — skipped.`);
          }
        } catch (err) {
          errors.push(`"${item.name}": failed to merge — ${err.message || err}. Skipped.`);
        }
      }
      if (merged.getPageCount() === 0) {
        // No page ended up in the output at all — nothing downstream could
        // do anything with this result, so this is a genuine node-level
        // failure, not a soft per-item case.
        throw new Error('Merge: no usable PDF or image pages in the input batch.');
      }
      const blob = new Blob([await merged.save()], { type: 'application/pdf' });
      return { items: [{ type: 'file', name: data?.outputName || 'merged.pdf', blob }], warnings, errors };
    },
  }),
  defineNode({
    type: 'split',
    category: 'organize',
    shape: 'card',
    label: 'Split',
    icon: IconPdfSplit,
    lane: 'client',
    fields: [],
    subtitle: () => 'one PDF per page',
    handles: mapHandles,
    // One-in-many-out for PDFs: every input PDF becomes N single-page
    // PDFs. Non-PDF items pass through unchanged with a warning — Split's
    // whole concept (pages) doesn't apply to them.
    run: async (items) => {
      const { items: out, warnings, errors } = await mapByType(items, {
        pdf: async (item) => {
          const src = await PDFDocument.load(await item.blob.arrayBuffer());
          const name = baseName(item.name);
          const pages = [];
          for (const i of src.getPageIndices()) {
            const doc = await PDFDocument.create();
            const [page] = await doc.copyPages(src, [i]);
            doc.addPage(page);
            const blob = new Blob([await doc.save()], { type: 'application/pdf' });
            pages.push({ type: 'file', name: `${name}-p${i + 1}.pdf`, blob });
          }
          return pages;
        },
      });
      return { items: out, warnings, errors };
    },
  }),
  defineNode({
    type: 'pages',
    category: 'organize',
    shape: 'card',
    label: 'Pages',
    icon: IconPdfExtract,
    lane: 'client',
    defaultData: () => ({ mode: 'keep', pages: '' }),
    // One `mode` field replaces the old separate Extract Pages / Remove
    // Pages nodes — same page-range parser, opposite set logic.
    fields: [
      { id: 'mode', label: 'Mode', type: 'select', options: ['keep', 'remove'] },
      {
        id: 'pages',
        label: 'Pages',
        type: 'text',
        monospace: true,
        placeholder: 'e.g. 1,3-5',
        hint: '1-indexed, comma-separated, ranges allowed.',
      },
    ],
    subtitle: (data) => {
      const verb = data?.mode === 'remove' ? 'removes' : 'keeps';
      const fallback = data?.mode === 'remove' ? 'nothing' : 'all pages';
      return `${verb} ${data?.pages || fallback}`;
    },
    handles: mapHandles,
    run: async (items, data) => {
      const mode = data?.mode === 'remove' ? 'remove' : 'keep';
      const { items: out, warnings, errors } = await mapByType(items, {
        pdf: async (item) => {
          const src = await PDFDocument.load(await item.blob.arrayBuffer());
          const targets = new Set(parsePageRange(data?.pages, src.getPageCount()));
          const keepIndices =
            mode === 'keep'
              ? src.getPageIndices().filter((i) => targets.has(i))
              : src.getPageIndices().filter((i) => !targets.has(i));
          const doc = await PDFDocument.create();
          const pages = await doc.copyPages(src, keepIndices);
          pages.forEach((page) => doc.addPage(page));
          const blob = new Blob([await doc.save()], { type: 'application/pdf' });
          return { type: 'file', name: item.name, blob };
        },
      });
      return { items: out, warnings, errors };
    },
  }),
];
