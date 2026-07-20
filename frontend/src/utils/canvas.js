// utils/canvas.js
//
// Every image-touching node (Orient, Crop, Resize, Annotate, Compress,
// Convert) draws onto a canvas and reads the result back out as a Blob —
// this is that shared shape, factored out once it started repeating
// across what used to be image.js's per-node implementations.
export async function withCanvas(blob, width, height, draw, outType, quality) {
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, bitmap, canvas);
  return new Promise((resolve) => canvas.toBlob(resolve, outType || blob.type || 'image/png', quality));
}
