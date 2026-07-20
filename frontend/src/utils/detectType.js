// utils/detectType.js
//
// MIME/extension sniffing so every multi-type node (Merge, Split, Pages,
// Orient, Crop, Annotate, Compress, Convert) dispatches per-item the same
// way instead of each re-implementing its own check. MIME wins when the
// browser/File API set one correctly; extension is the fallback for blobs
// that lost their MIME (e.g. a Blob rebuilt by canvas.toBlob with no
// explicit type, or a fetch() whose server sent no Content-Type).
const PDF_EXT = /\.pdf$/i;
const IMAGE_EXT = /\.(jpe?g|png|webp|gif|bmp)$/i;

export function detectItemType(item) {
  const mime = item?.blob?.type || '';
  if (mime === 'application/pdf') return 'pdf';
  if (mime.startsWith('image/')) return 'image';

  const name = item?.name || '';
  if (PDF_EXT.test(name)) return 'pdf';
  if (IMAGE_EXT.test(name)) return 'image';

  return 'unknown';
}
