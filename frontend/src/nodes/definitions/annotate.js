// nodes/definitions/annotate.js — draws text onto every page/image.
import { PDFDocument, degrees, StandardFonts, rgb } from 'pdf-lib';
import { defineNode, mapHandles } from './shared';
import { mapByType } from '../../utils/nodeRun';
import { withCanvas } from '../../utils/canvas';
import { IconWatermark } from '../icons';

export const annotateNodes = [
  defineNode({
    type: 'annotate',
    category: 'annotate',
    shape: 'card',
    label: 'Annotate',
    icon: IconWatermark,
    lane: 'client',
    defaultData: () => ({ mode: 'watermark', text: 'CONFIDENTIAL', opacity: '0.3', position: 'bottom-center', startAt: '1' }),
    // Watermark and Page Numbers are both "draw text on every page/image",
    // same underlying draw call, different placement math — one mode field.
    // Page Numbers is PDF-only (an image has no "pages"); an image item in
    // that mode passes through with a warning via mapByType's no-handler
    // path, same mechanism as every other unsupported-type case.
    fields: [
      { id: 'mode', label: 'Mode', type: 'select', options: ['watermark', 'page-numbers'] },
      { id: 'text', label: 'Watermark text', type: 'text', showIf: (d) => (d?.mode ?? 'watermark') === 'watermark' },
      { id: 'opacity', label: 'Opacity (0-1)', type: 'text', monospace: true, showIf: (d) => (d?.mode ?? 'watermark') === 'watermark' },
      {
        id: 'position',
        label: 'Position',
        type: 'select',
        options: ['bottom-center', 'bottom-right', 'bottom-left', 'top-right'],
        showIf: (d) => d?.mode === 'page-numbers',
      },
      { id: 'startAt', label: 'Start at', type: 'text', monospace: true, showIf: (d) => d?.mode === 'page-numbers' },
    ],
    subtitle: (data) => (data?.mode === 'page-numbers' ? data?.position : data?.text),
    handles: mapHandles,
    run: async (items, data) => {
      const mode = data?.mode === 'page-numbers' ? 'page-numbers' : 'watermark';
      let handlers;

      if (mode === 'watermark') {
        const text = data?.text || 'WATERMARK';
        const opacity = parseFloat(data?.opacity) || 0.3;
        handlers = {
          pdf: async (item) => {
            const doc = await PDFDocument.load(await item.blob.arrayBuffer());
            const font = await doc.embedFont(StandardFonts.HelveticaBold);
            doc.getPages().forEach((page) => {
              const { width, height } = page.getSize();
              const size = Math.min(width, height) / 8;
              const textWidth = font.widthOfTextAtSize(text, size);
              page.drawText(text, {
                x: width / 2 - textWidth / 2,
                y: height / 2,
                size,
                font,
                color: rgb(0.5, 0.5, 0.5),
                opacity,
                rotate: degrees(45),
              });
            });
            const blob = new Blob([await doc.save()], { type: 'application/pdf' });
            return { type: 'file', name: item.name, blob };
          },
          image: async (item) => {
            const bitmap = await createImageBitmap(item.blob);
            const blob = await withCanvas(item.blob, bitmap.width, bitmap.height, (ctx, bm) => {
              ctx.drawImage(bm, 0, 0);
              ctx.globalAlpha = opacity;
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = '#000000';
              ctx.font = `${Math.round(bitmap.width / 12)}px sans-serif`;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.save();
              ctx.translate(bitmap.width / 2, bitmap.height / 2);
              ctx.rotate((-30 * Math.PI) / 180);
              ctx.strokeText(text, 0, 0);
              ctx.fillText(text, 0, 0);
              ctx.restore();
            });
            return { type: 'file', name: item.name, blob };
          },
        };
      } else {
        const start = parseInt(data?.startAt, 10) || 1;
        const position = data?.position || 'bottom-center';
        handlers = {
          pdf: async (item) => {
            const doc = await PDFDocument.load(await item.blob.arrayBuffer());
            const font = await doc.embedFont(StandardFonts.Helvetica);
            doc.getPages().forEach((page, i) => {
              const { width, height } = page.getSize();
              const text = String(start + i);
              const size = 10;
              const textWidth = font.widthOfTextAtSize(text, size);
              const margin = 24;
              const positions = {
                'bottom-center': { x: width / 2 - textWidth / 2, y: margin },
                'bottom-right': { x: width - margin - textWidth, y: margin },
                'bottom-left': { x: margin, y: margin },
                'top-right': { x: width - margin - textWidth, y: height - margin },
              };
              const pos = positions[position] || positions['bottom-center'];
              page.drawText(text, { ...pos, size, font, color: rgb(0, 0, 0) });
            });
            const blob = new Blob([await doc.save()], { type: 'application/pdf' });
            return { type: 'file', name: item.name, blob };
          },
        };
      }

      const { items: out, warnings, errors } = await mapByType(items, handlers);
      return { items: out, warnings, errors };
    },
  }),
];
