# Flux — Project Guide

What this is, why it's built this way, and how the pieces fit together.
Written for future-you (or anyone else) picking this repo back up without
the context that was live in someone's head while building it.

---

## 1. What Flux is

A single tool that does what iLovePDF and iLoveIMG do — merge, split,
compress, crop, watermark, convert — but as a **visual pipeline** instead
of a page of single-purpose buttons. You drag nodes onto a canvas, wire
them together, and run the whole chain on one file or a batch at once.
Most of it runs entirely client-side (pdf-lib + Canvas in the browser);
nothing is uploaded to a server unless a node explicitly needs one
(none do yet — see §7).

It's built on top of a generic React Flow + Zustand + FastAPI graph
editor (the original technical-assessment submission). The graph editor,
canvas, node-card rendering, and pipeline-shape-check backend are
unchanged; everything described below is the document-processing layer
built on top of it.

---

## 2. Design philosophy

**One node, one job, smart about its inputs.** A node is named after what
it *does* (Compress, Crop, Convert), never after what it does it *to*
(Compress~~PDF~~, Compress~~Image~~). Inside `run()`, a node inspects each
item's real type (`utils/detectType.js`) and dispatches to the right
internal routine. Same idea as `file` piping into `xargs` — the pipeline
doesn't need a `gzip-for-logs` and a `gzip-for-configs`, it needs one
`gzip` that doesn't care what's in the file.

This is why the catalog is **11 node types**, not 21: anywhere two node
types existed only because they operated on different file types with the
same conceptual operation (`Compress PDF` / `Compress Image`, `Extract
Pages` / `Remove Pages`), they're one node with a mode field. Anywhere
they're genuinely different operations — Resize a raster image vs. Crop a
page, different math and different intent — they stay separate.

**One graph node = one instance = one queue.** When N edges land on the
same target handle, the executor concatenates all of them into a single
`items` array and calls that node's `run()` **once**. There is exactly
one call to the compression routine, one call to the crop routine, no
matter how many upstream branches feed it.

**Parallel where items are independent, sequential where order is state.**
Per-item work that doesn't depend on other items (compress each file, crop
each file) runs concurrently. Per-item work where later items depend on
earlier ones (append page 4 after page 3 in Merge) runs as a sequential
loop. §5 has the exact rule.

**Guardrails live on the connection, not just in the node.** A node doing
exactly what it's told isn't enough if the *graph* is malformed — two
sources feeding one 1:1 node, or one node fanning into two 1:1 nodes that
reconverge downstream, silently duplicates or corrupts a batch without any
single node being "wrong." §4 makes that class of graph structurally
impossible to draw, with an explicit per-node escape hatch for the
handful of nodes where "many things converging" is the point (Merge,
Output).

---

## 3. Node catalog

11 node types, 5 categories. Categories double as the palette's tabs
(`nodes/definitions/shared.js`'s `CATEGORIES`).

### Input/Output — `nodes/definitions/io.js`

| Node | Role | Modes | Notes |
|---|---|---|---|
| **Input** | source | File Upload · Folder · URL/API · *FTP / SSH / Web Scrape (deferred, shown disabled)* | One `sourceType` field; the inspector shows only the fields for the selected mode. Accepts any file type undifferentiated — type-specific handling starts downstream. |
| **Output** | sink | Download (zips if batch > 1) · Save to Folder (File System Access API) · *Push to API/FTP/SSH (deferred)* | Same one-node-many-modes shape as Input. |

### Organize — `nodes/definitions/organize.js`

| Node | Shape | What it does |
|---|---|---|
| **Merge** | reduce (many→one) | Combines everything in its queue into a single PDF, in edge order. A PDF item contributes its pages as-is; an image becomes one full-bleed page. |
| **Split** | expand (one→many) | Explodes a multi-page PDF into one single-page PDF per page. |
| **Pages** | map (one→one) | Keep-or-remove a page range. One `mode: keep / remove` field, same page-range parser, opposite set logic. |

### Transform — `nodes/definitions/transform.js`

| Node | What it does |
|---|---|
| **Orient** | Rotate (0/90/180/270°) and/or flip in one node — both are "change how the page/image sits." Flip on a PDF item is a documented no-op (pdf-lib can't flip page content without rasterizing it) — the rotation still applies, and a warning explains why flip didn't. |
| **Crop** | `mode: margin` trims an inset from every edge (pdf + image). `mode: rectangle` is an arbitrary x/y/width/height crop, **images only** — a PDF item in rectangle mode falls back to margin cropping with a warning rather than silently no-op'ing or erroring the whole batch. |
| **Resize** | Pixel width/height scaling, **image-only**. A PDF page isn't "resized" the way a raster is — see §6 for why, and how to extend this later without changing the node's shape. |

### Annotate — `nodes/definitions/annotate.js`

| Node | What it does |
|---|---|
| **Annotate** | One `mode` field: `watermark` (diagonal repeated/centered text, opacity — pdf + image) or `page-numbers` (footer numbering, position, start-at — **PDF only**, since an image has no "pages"). An image in page-numbers mode passes through with a warning, same mechanism as every other unsupported-type case. |

### Optimize — `nodes/definitions/optimize.js`

| Node | What it does |
|---|---|
| **Compress** | PDF → re-pack object streams (pdf-lib's real ceiling without Ghostscript). Image → canvas re-encode at a quality setting. `quality` only applies to images; PDFs ignore it. |
| **Convert** | Image ↔ image (jpeg/png/webp) today. Extension point for PDF → image / PDF → Office once `pdf.js` or a backend job exists (§7). |

---

## 4. Connection logic — how a malformed graph becomes impossible to draw

Every handle declares two things (`nodes/definitions/*.js`'s `handles()`
functions):

```js
{ type: 'target', id: `${nodeId}-input`, itemType: 'file', cardinality: 'single' }
```

**`itemType`** — what kind of item flows through. Every v1 node is
type-agnostic internally, so today there's effectively one value, `'file'`.
It stays on the handle as an extension point: the day a non-file (e.g.
tabular data) branch of the pipeline exists, its ports get a different
`itemType` and connection validation starts actually rejecting
cross-connections instead of always passing.

**`cardinality`** — how many edges may land on a handle:

| Handle | Default | Who overrides it, and why |
|---|---|---|
| Source (output) handles | `'multi'` | Fanning one batch out to several independent downstream chains is legitimate — leave it open. |
| Target handles on **map** nodes (Split, Pages, Orient, Crop, Resize, Annotate, Compress, Convert) | `'single'` (`shared.js`'s `mapHandles`) | A map node's contract is "one coherent batch in, transformed batch out." Two edges landing here would silently splice two unrelated batches into one queue — this is the actual fix for the original graph bug. |
| Target handle on **Merge** | `'multi'` (explicit override) | Its entire job is combining many things into one. |
| Target handle on **Output** | `'multi'` (explicit override) | Terminal sink packaging whatever arrives — no reprocessing, so no duplication risk. |

**Validation timing:** `ui.js`'s `isValidConnection`, called by React Flow
at drag-time against the *current* live edge list (read via
`useStore.getState()`, not a closured selector, since React Flow calls
this outside React's render cycle). A second edge dragged onto a
`'single'` target simply snaps back — rejected before it's ever created,
not accepted and discovered wrong after a run.

**Cycles:** caught by the executor's topo sort (`utils/executor.js`,
throws before running anything) and by the backend's independent DFS
check (`main.py`'s `/pipelines/parse`, used to highlight cycle edges amber
via `utils/dag.js`). **Decision:** left as a run/submit-time check rather
than adding live DFS-at-connection-time. A drawn cycle is inert until you
try to run it — unlike the cardinality bug, it can't silently corrupt a
result, so blocking the drag itself would add real complexity (recompute
reachability on every connection) for a case the existing check already
catches cleanly before anything executes.

**Self-loops:** a node can't connect to itself (checked first, cheaply,
in `isValidConnection`).

---

## 5. Data flow & computation logic

- Every edge conceptually carries an **array of items**, `{ type, name,
  blob }`. A batch of one file is not a special case.
- A node's actual input is all edges landing on all of its target
  handles, concatenated in edge-creation order. With cardinality capped
  per §4, in practice this is almost always exactly one edge's output —
  except Merge and Output, where concatenating several edges is the
  intended behavior.
- The executor (`utils/executor.js`) runs nodes in topological order
  (Kahn's algorithm) and calls each node's `run(items, data)` **exactly
  once** per pipeline run.
- A node's output becomes the available input for every node downstream
  of it — batch-native the whole way through, source to sink.

**Parallel vs. sequential — the actual rule:**

| Node | Per-item shape | Execution |
|---|---|---|
| Pages, Orient, Crop, Resize, Annotate, Compress, Convert | each item transforms independently | `mapByType` (`utils/nodeRun.js`) — `Promise.all`, output array order preserved by mapping, not completion order |
| Split | each *page* of each document is independent | `mapByType` with a handler that returns an array (one-to-many) |
| Merge | later items append after earlier ones — output page order **is** input edge/item order | `reduceByType` — sequential `for` loop, has to be a queue or page order becomes nondeterministic |

**Not built yet:** a Web Worker pool so a very large batch doesn't block
the UI thread. Still main-thread `await`-yielded async. Real threading
(OffscreenCanvas plumbing for the Canvas-based nodes) is a separate pass.

---

## 6. Error and warning policy

Standardized in `utils/nodeRun.js`, used by every multi-type node via
`mapByType` / `reduceByType`. Two outcomes, kept deliberately distinct:

- **Warning** — the item's type has no handler in this node. Could be a
  genuinely undetected type, or a known type this node just doesn't act
  on (an image landing on Split, which only understands `pdf`). The item
  **passes through unchanged** — not dropped, not silently "processed" —
  and a warning is recorded against the node's result.
- **Error** — the item's type *does* have a handler, but the handler
  threw (corrupt PDF, unreadable image). The item is **dropped** from
  the output (an unreadable file can't be passed downstream as if it
  worked), and the error is recorded.

Neither case throws past `nodeRun.js` — one bad item never takes the rest
of the batch down with it, and never fails the node or the pipeline run.
`utils/executor.js` surfaces `warnings`/`errors` on each node's status
(visible in `ExecutionToast`) rather than stopping execution.

A node's `run()` can still throw for genuine node-level failures — no
usable input at all (Merge ending up with zero pages), a fetch that fails
entirely (Input's URL mode), a missing browser capability (Output's
Save-to-Folder without File System Access API support). Those remain hard
stops, caught by `executor.js`'s existing try/catch, because there is no
partial result that means anything in those cases.

This resolves functionality.md §7 q2 (unknown-type items pass through
with a warning, never hard-error the whole node) as a general policy, not
a one-off — every multi-type node gets it for free by using
`mapByType`/`reduceByType` instead of hand-rolling dispatch.

---

## 7. Deferred / future work

- **Input's `FTP`/`SSH`/`Web Scrape` modes, Output's `Push to API/FTP/SSH`
  mode** — need a backend job endpoint. No browser socket/credential
  story exists for these regardless of node design. Shown in the mode
  dropdown as disabled options so the target shape is visible.
- **Convert → PDF-to-image, PDF-to-Office, Office-to-PDF** — need
  `pdf.js` (real added dependency) and/or LibreOffice `--headless` on a
  backend. Same node, new handler keys inside `run()`, not a new node type.
- **Resize for PDF (page-content scaling)** — deliberately left
  image-only for v1 (functionality.md §7 q3): a PDF page's size isn't
  "resized" the way a raster is, and it's a rarer, distinct operation.
  Extending it is one new `pdf` handler key passed to `mapByType` (scale
  each page's MediaBox + content via pdf-lib's `page.scale()`) — no
  change to the node's fields, handles, or shape.
- **A `Security` node** (Protect/Unlock/Sign/Redact) — `pdf-lib` cannot
  write or remove PDF encryption at all; not a lane choice, the client
  library genuinely can't do it. Needs a crypto library or a backend.
- **An `OCR` node** — needs `tesseract.js` (client, slow at scale) or a
  backend Tesseract/OCRmyPDF job (server, faster). Pick one lane later.
- **Repair PDF, PDF/A conversion** — need qpdf/Ghostscript-class
  structural work, backend-only.
- **Upscale / Remove-Background** (image catalog) — need a model,
  backend-only regardless of node design.
- **Web Worker pool** for large batches (§5).
- **Live cycle-prevention at connection-time** — deliberately deferred
  (§4); the run-time check already catches it before anything executes,
  and a drawn-but-unrun cycle can't corrupt a result the way the
  cardinality bug could.

---

## 8. How to add a node

See the header comment in `nodes/definitions/index.js` — it's kept there,
next to the code, so it can't drift out of sync with reality. Short
version: pick a category file, add one `defineNode({...})` entry with
`type`, `category`, `shape`, `label`, `icon`, `lane`, and a `run(items,
data)` that returns either a plain items array or `{ items, warnings?,
errors? }`. Nothing else needs to change — the palette, inspector,
canvas rendering, connection validation, and executor all derive from
this one array.
