// nodes/definitions/io.js — pipeline entry/exit points for Flux.
//
// One node per role (Input, Output), each with a mode field that switches
// which inspector fields show (functionality.md §2's "one node, many
// modes" shape) — replaces the old separate fileSource/urlFetch nodes.
// Same `lane: 'client'`, `run(items, data)` contract as every other Flux
// node — see utils/executor.js and utils/nodeRun.js.
import { Position } from 'reactflow';
import JSZip from 'jszip';
import { defineNode } from './shared';
import { IconFileSource, IconDownload } from '../icons';

function triggerDownload(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function downloadItems(items, zipName) {
  if (items.length === 0) return items;
  if (items.length === 1) {
    triggerDownload(items[0].blob, items[0].name);
    return items;
  }
  const zip = new JSZip();
  items.forEach((item, i) => zip.file(item.name || `file-${i}`, item.blob));
  triggerDownload(await zip.generateAsync({ type: 'blob' }), zipName || 'output.zip');
  return items;
}

async function saveToFolder(items) {
  // File System Access API — Chromium only as of this writing. A missing
  // capability isn't a per-item warning, it's a node-level failure: there
  // is no fallback that still does what "Save to Folder" promised, so this
  // throws (executor.js's existing hard-stop path) rather than silently
  // downloading instead.
  if (!window.showDirectoryPicker) {
    throw new Error('Save to Folder needs a Chromium-based browser (File System Access API not available). Use Download instead.');
  }
  const dirHandle = await window.showDirectoryPicker();
  for (const item of items) {
    const fileHandle = await dirHandle.getFileHandle(item.name || 'file', { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(item.blob);
    await writable.close();
  }
  return items;
}

// Node `type` strings deliberately aren't 'input'/'output' — those are
// React Flow's own reserved built-in type names, and it silently applies
// `.react-flow__node-input`/`-output` CSS from reactflow/dist/style.css
// (white background, fixed 150px width, border) on top of whatever a
// custom nodeTypes renderer draws, regardless of which component actually
// handles the type. Any future node type should avoid 'input', 'output',
// 'default', and 'group' for the same reason.
export const ioNodes = [
  defineNode({
    type: 'docInput',
    category: 'io',
    shape: 'trigger',
    label: 'Input',
    icon: IconFileSource,
    lane: 'client',
    defaultData: () => ({ sourceType: 'file', fileList: [], url: '' }),
    fields: [
      {
        id: 'sourceType',
        label: 'Source',
        type: 'select',
        options: [
          { value: 'file', label: 'File Upload' },
          { value: 'folder', label: 'Folder' },
          { value: 'url', label: 'URL / API' },
          { value: 'ftp', label: 'FTP (coming soon)', disabled: true },
          { value: 'ssh', label: 'SSH (coming soon)', disabled: true },
          { value: 'scrape', label: 'Web Scrape (coming soon)', disabled: true },
        ],
      },
      {
        id: 'fileList',
        label: 'Files',
        type: 'file',
        multiple: true,
        showIf: (d) => (d?.sourceType ?? 'file') === 'file',
      },
      {
        id: 'fileList',
        label: 'Folder',
        type: 'folder',
        showIf: (d) => d?.sourceType === 'folder',
      },
      {
        id: 'url',
        label: 'URL',
        type: 'text',
        monospace: true,
        placeholder: 'https://example.com/file.pdf',
        showIf: (d) => d?.sourceType === 'url',
      },
    ],
    subtitle: (data) => {
      if (data?.sourceType === 'url') return data?.url || 'no url';
      const n = data?.fileList?.length || 0;
      return n ? `${n} file${n > 1 ? 's' : ''}` : 'no files';
    },
    // Accepts *any* file type undifferentiated — type-specific handling
    // starts downstream, in the node that actually needs to know the type
    // (see utils/detectType.js).
    handles: (id) => [{ type: 'source', position: Position.Right, id: `${id}-files`, itemType: 'file', cardinality: 'multi' }],
    // Ignores upstream items (it's a source) — the batch it produces
    // depends entirely on the selected mode.
    run: async (_items, data) => {
      const sourceType = data?.sourceType ?? 'file';
      if (sourceType === 'url') {
        if (!data?.url) return [];
        // A fetch failure here is a genuine node-level failure (there is
        // no batch to fall back to), so it throws rather than warning.
        const response = await fetch(data.url);
        if (!response.ok) throw new Error(`Fetch failed: ${response.status} ${response.statusText}`);
        const blob = await response.blob();
        const name = data.url.split('/').filter(Boolean).pop() || 'download';
        return [{ type: 'file', name, blob }];
      }
      // 'file' and 'folder' both resolve to a picked-files array; folder
      // picks use webkitRelativePath so nested structure survives in the name.
      return (data?.fileList || []).map((file) => ({
        type: 'file',
        name: file.webkitRelativePath || file.name,
        blob: file,
      }));
    },
  }),
  defineNode({
    type: 'docOutput',
    category: 'io',
    shape: 'round',
    label: 'Output',
    icon: IconDownload,
    lane: 'client',
    defaultData: () => ({ outputType: 'download', zipName: 'output.zip' }),
    fields: [
      {
        id: 'outputType',
        label: 'Output',
        type: 'select',
        options: [
          { value: 'download', label: 'Download' },
          { value: 'folder', label: 'Save to Folder' },
          { value: 'api', label: 'Push to API / FTP / SSH (coming soon)', disabled: true },
        ],
      },
      {
        id: 'zipName',
        label: 'Zip filename',
        type: 'text',
        monospace: true,
        showIf: (d) => (d?.outputType ?? 'download') === 'download',
      },
    ],
    subtitle: (data) => ((data?.outputType ?? 'download') === 'folder' ? 'saves to folder' : 'downloads results'),
    // Sink: receiving results from several independent upstream chains is
    // expected here (download the compressed *and* the converted copy) —
    // it doesn't reprocess content, so unlike a map node there's no
    // duplication risk in accepting many edges.
    handles: (id) => [{ type: 'target', position: Position.Left, id: `${id}-input`, itemType: 'file', cardinality: 'multi' }],
    run: async (items, data) => {
      if (items.length === 0) return items;
      if ((data?.outputType ?? 'download') === 'folder') return saveToFolder(items);
      return downloadItems(items, data?.zipName);
    },
  }),
];
