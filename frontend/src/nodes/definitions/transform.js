// nodes/definitions/transform.js — geometry nodes: Orient, Crop, Resize.
import { PDFDocument, degrees } from 'pdf-lib';
import { defineNode, mapHandles } from './shared';
import { mapByType } from '../../utils/nodeRun';
import { withCanvas } from '../../utils/canvas';
import { parsePageRange } from '../../utils/pageRange';
import { IconRotate, IconCrop, IconImageResize } from '../icons';

export const transformNodes = [
  defineNode({
    type: 'orient',
    category: 'transform',
    shape: 'card',
    label: 'Orient',
    icon: IconRotate,
    lane: 'client',
    defaultData: () => ({ rotate: '0', flip: 'none', pages: '' }),
    // Rotate and flip are both "change how the page/image sits" — one
    // mental action, one node. Replaces the old pdfRotate/imageRotate/imageFlip.
    fields: [
      { id: 'rotate', label: 'Rotate', type: 'select', options: ['0', '90', '180', '270'] },
      { id: 'flip', label: 'Flip', type: 'select', options: ['none', 'horizontal', 'vertical'] },
      { id: 'pages', label: 'Pages (PDF only)', type: 'text', monospace: true, placeholder: 'blank = all pages' },
    ],
    subtitle: (data) => {
      const parts = [];
      if (data?.rotate && data.rotate !== '0') parts.push(`${data.rotate}°`);
      if (data?.flip && data.flip !== 'none') parts.push(data.flip);
      return parts.length ? parts.join(', ') : 'no change';
    },
    handles: mapHandles,
    run: async (items, data) => {
      const delta = parseInt(data?.rotate, 10) || 0;
      const flip = data?.flip || 'none';
      const { items: out, warnings, errors } = await mapByType(items, {
        pdf: async (item) => {
          const doc = await PDFDocument.load(await item.blob.arrayBuffer());
          const targets = parsePageRange(data?.pages, doc.getPageCount());
          targets.forEach((i) => {
            const page = doc.getPage(i);
            if (delta) page.setRotation(degrees(page.getRotation().angle + delta));
          });
          const blob = new Blob([await doc.save()], { type: 'application/pdf' });
          const result = { type: 'file', name: item.name, blob };
          // pdf-lib has no primitive for flipping page content without
          // rasterizing it — genuinely out of scope for this pass. The
          // rotation still applies; flip is a documented no-op on PDFs.
          return flip !== 'none'
            ? { result, warning: `"${item.name}": flip isn't supported for PDFs yet — rotation applied, flip skipped.` }
            : result;
        },
        image: async (item) => {
          const bitmap = await createImageBitmap(item.blob);
          const swap = delta === 90 || delta === 270;
          const width = swap ? bitmap.height : bitmap.width;
          const height = swap ? bitmap.width : bitmap.height;
          const blob = await withCanvas(item.blob, width, height, (ctx, bm) => {
            ctx.translate(width / 2, height / 2);
            ctx.rotate((delta * Math.PI) / 180);
            ctx.scale(flip === 'horizontal' ? -1 : 1, flip === 'vertical' ? -1 : 1);
            ctx.drawImage(bm, -bitmap.width / 2, -bitmap.height / 2);
          });
          return { type: 'file', name: item.name, blob };
        },
      });
      return { items: out, warnings, errors };
    },
  }),
  defineNode({
    type: 'crop',
    category: 'transform',
    shape: 'card',
    label: 'Crop',
    icon: IconCrop,
    lane: 'client',
    defaultData: () => ({ mode: 'margin', marginPx: '20', x: '0', y: '0', width: '400', height: '400' }),
    // margin: trims an inset from every edge, works for pdf and image.
    // rectangle: arbitrary x/y/width/height — images only (open question
    // §7.1: kept as a second mode rather than dropped, since it's a real
    // capability loss otherwise). A PDF item in rectangle mode falls back
    // to margin cropping with a warning, instead of silently ignoring the
    // node or hard-erroring the whole run.
    fields: [
      { id: 'mode', label: 'Mode', type: 'select', options: ['margin', 'rectangle'] },
      { id: 'marginPx', label: 'Margin (pt / px)', type: 'text', monospace: true, showIf: (d) => (d?.mode ?? 'margin') === 'margin' },
      { id: 'x', label: 'X (image only)', type: 'text', monospace: true, showIf: (d) => d?.mode === 'rectangle' },
      { id: 'y', label: 'Y (image only)', type: 'text', monospace: true, showIf: (d) => d?.mode === 'rectangle' },
      { id: 'width', label: 'Width (image only)', type: 'text', monospace: true, showIf: (d) => d?.mode === 'rectangle' },
      { id: 'height', label: 'Height (image only)', type: 'text', monospace: true, showIf: (d) => d?.mode === 'rectangle' },
    ],
    subtitle: (data) =>
      data?.mode === 'rectangle' ? `rect ${data.width ?? 400}×${data.height ?? 400}` : `${data?.marginPx ?? '20'} margin`,
    handles: mapHandles,
    run: async (items, data) => {
      const mode = data?.mode === 'rectangle' ? 'rectangle' : 'margin';
      const margin = parseInt(data?.marginPx, 10) || 20;
      const { items: out, warnings, errors } = await mapByType(items, {
        pdf: async (item) => {
          const doc = await PDFDocument.load(await item.blob.arrayBuffer());
          doc.getPages().forEach((page) => {
            const { width, height } = page.getSize();
            page.setCropBox(margin, margin, Math.max(1, width - margin * 2), Math.max(1, height - margin * 2));
          });
          const blob = new Blob([await doc.save()], { type: 'application/pdf' });
          const result = { type: 'file', name: item.name, blob };
          return mode === 'rectangle'
            ? { result, warning: `"${item.name}": rectangle crop applies to images only — used margin crop for this PDF instead.` }
            : result;
        },
        image: async (item) => {
          if (mode === 'rectangle') {
            const x = parseInt(data?.x, 10) || 0;
            const y = parseInt(data?.y, 10) || 0;
            const w = parseInt(data?.width, 10) || 400;
            const h = parseInt(data?.height, 10) || 400;
            const blob = await withCanvas(item.blob, w, h, (ctx, bitmap) => ctx.drawImage(bitmap, x, y, w, h, 0, 0, w, h));
            return { type: 'file', name: item.name, blob };
          }
          const bitmap = await createImageBitmap(item.blob);
          const w = Math.max(1, bitmap.width - margin * 2);
          const h = Math.max(1, bitmap.height - margin * 2);
          const blob = await withCanvas(item.blob, w, h, (ctx, bm) => ctx.drawImage(bm, margin, margin, w, h, 0, 0, w, h));
          return { type: 'file', name: item.name, blob };
        },
      });
      return { items: out, warnings, errors };
    },
  }),
  defineNode({
    type: 'resize',
    category: 'transform',
    shape: 'card',
    label: 'Resize',
    icon: IconImageResize,
    lane: 'client',
    defaultData: () => ({ width: '800', height: '600' }),
    fields: [
      { id: 'width', label: 'Width (px)', type: 'text', monospace: true },
      { id: 'height', label: 'Height (px)', type: 'text', monospace: true },
    ],
    subtitle: (data) => (data?.width && data?.height ? `${data.width}×${data.height}` : undefined),
    handles: mapHandles,
    // Image-only in v1 (§7 q3 — decided): a PDF page's size isn't really
    // "resized" the way a raster image is; page-content scaling is a
    // different, rarer op. Left as an extension point rather than a wall —
    // a PDF item today just passes through with a warning via mapByType's
    // no-handler path; adding real support later is one new `pdf` handler
    // key here (scale each page's MediaBox + redraw its content via
    // pdf-lib's `page.scale()`), no shape change to this node or its
    // fields/handles.
    run: async (items, data) => {
      const width = parseInt(data?.width, 10) || 800;
      const height = parseInt(data?.height, 10) || 600;
      const { items: out, warnings, errors } = await mapByType(items, {
        image: async (item) => {
          const blob = await withCanvas(item.blob, width, height, (ctx, bitmap) => ctx.drawImage(bitmap, 0, 0, width, height));
          return { type: 'file', name: item.name, blob };
        },
      });
      return { items: out, warnings, errors };
    },
  }),
];
