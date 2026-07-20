// nodes/definitions/optimize.js — Compress, Convert.
import { PDFDocument } from 'pdf-lib';
import { defineNode, mapHandles } from './shared';
import { mapByType } from '../../utils/nodeRun';
import { withCanvas } from '../../utils/canvas';
import { IconCompress, IconImageConvert } from '../icons';

export const optimizeNodes = [
  defineNode({
    type: 'compress',
    category: 'optimize',
    shape: 'card',
    label: 'Compress',
    icon: IconCompress,
    lane: 'client',
    defaultData: () => ({ quality: '0.7' }),
    fields: [{ id: 'quality', label: 'Quality (0-1, images only)', type: 'text', monospace: true }],
    subtitle: (data) => `quality ${data?.quality ?? '0.7'} (images) · re-pack (PDF)`,
    handles: mapHandles,
    // Detects each item's type and applies the right routine: PDF ->
    // re-pack object streams (pdf-lib's real ceiling without Ghostscript);
    // image -> canvas re-encode at a quality setting. `quality` only
    // applies where it can (images); PDFs ignore it.
    run: async (items, data) => {
      const quality = parseFloat(data?.quality) || 0.7;
      const { items: out, warnings, errors } = await mapByType(items, {
        pdf: async (item) => {
          const doc = await PDFDocument.load(await item.blob.arrayBuffer());
          const blob = new Blob([await doc.save({ useObjectStreams: true })], { type: 'application/pdf' });
          return { type: 'file', name: item.name, blob };
        },
        // PNGs re-encode as JPEG to actually shrink (PNG is lossless —
        // canvas can't "compress" it the way a quality slider implies);
        // JPEG/WebP keep their own type.
        image: async (item) => {
          const outType = item.blob.type === 'image/png' ? 'image/jpeg' : item.blob.type || 'image/jpeg';
          const bitmap = await createImageBitmap(item.blob);
          const blob = await withCanvas(item.blob, bitmap.width, bitmap.height, (ctx, bm) => ctx.drawImage(bm, 0, 0), outType, quality);
          return { type: 'file', name: item.name, blob };
        },
      });
      return { items: out, warnings, errors };
    },
  }),
  defineNode({
    type: 'convert',
    category: 'optimize',
    shape: 'card',
    label: 'Convert',
    icon: IconImageConvert,
    lane: 'client',
    defaultData: () => ({ format: 'jpeg' }),
    fields: [{ id: 'format', label: 'Format', type: 'select', options: ['jpeg', 'png', 'webp'] }],
    subtitle: (data) => `to ${data?.format ?? 'jpeg'}`,
    handles: mapHandles,
    // Image <-> image today. Extension point for PDF -> image and PDF ->
    // Office once pdf.js / a backend job exist (functionality.md §6) —
    // same node, more handler keys inside run(), not a new node type. A
    // PDF item today just passes through with a warning via mapByType's
    // no-handler path.
    run: async (items, data) => {
      const format = data?.format || 'jpeg';
      const outType = `image/${format}`;
      const ext = format === 'jpeg' ? 'jpg' : format;
      const { items: out, warnings, errors } = await mapByType(items, {
        image: async (item) => {
          const bitmap = await createImageBitmap(item.blob);
          const blob = await withCanvas(item.blob, bitmap.width, bitmap.height, (ctx, bm) => ctx.drawImage(bm, 0, 0), outType);
          const name = item.name.replace(/\.[^.]+$/, '') + `.${ext}`;
          return { type: 'file', name, blob };
        },
      });
      return { items: out, warnings, errors };
    },
  }),
];
