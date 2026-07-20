// utils/nodeRun.js
//
// Standard error/warning policy for every multi-type node (§5 of the
// functionality spec). Two distinct outcomes, kept deliberately separate
// because they mean different things to the person looking at the result:
//
// - WARNING: the item's type has no handler in this node (either genuinely
//   undetected, or a known type this node just doesn't act on — e.g. an
//   image landing on Split, which only understands `pdf`). The item is not
//   an error; it passes through unchanged so it isn't silently dropped
//   from the batch, and a warning is recorded so it isn't silently
//   "processed" either.
// - ERROR: the item's type DOES have a handler, but the handler threw
//   (corrupt PDF, unreadable image, etc). That is a real per-item failure.
//   The item is dropped from the output (an unreadable file can't be
//   passed downstream as if it worked) and the error is recorded.
//
// Neither case throws past this helper — a bad item never takes the rest
// of the batch down with it, and never crashes the whole node/pipeline run
// (see utils/executor.js, which surfaces warnings/errors on the node's
// status instead of failing the run). A node's `run()` can still throw for
// genuine node-level failures (no usable input at all, bad config) — that
// remains a hard stop, handled by executor.js's existing try/catch.
import { detectItemType } from './detectType';

// Runs one item through the handler for its detected type.
// `handlers` is a map of detected-type -> async (item) => result, where
// result is one of:
//   - a single output item                     -> one-to-one (map)
//   - an array of output items                  -> one-to-many (e.g. Split)
//   - { result: item | item[], warning: string } -> output item(s) plus a
//     warning attached (e.g. Crop's rectangle mode falling back to margin
//     for a PDF item — the item still processes, but the person should
//     know why the setting didn't fully apply).
export async function dispatchItem(item, handlers) {
  const type = detectItemType(item);
  const handler = handlers[type];

  if (!handler) {
    return {
      items: [item],
      warning: `"${item.name}": type "${type}" isn't handled by this node — passed through unchanged.`,
    };
  }

  try {
    const outcome = await handler(item);
    if (outcome && typeof outcome === 'object' && 'result' in outcome) {
      const items = Array.isArray(outcome.result) ? outcome.result : [outcome.result];
      return { items, warning: outcome.warning };
    }
    const items = Array.isArray(outcome) ? outcome : [outcome];
    return { items };
  } catch (err) {
    return { items: [], error: `"${item.name}": ${err.message || String(err)}` };
  }
}

function collect(outcomes) {
  return {
    items: outcomes.flatMap((o) => o.items),
    warnings: outcomes.map((o) => o.warning).filter(Boolean),
    errors: outcomes.map((o) => o.error).filter(Boolean),
  };
}

// Per-item work that's independent of every other item (compress each
// file, crop each file) — genuinely concurrent, output array order
// preserved by mapping, not by completion order.
export async function mapByType(items, handlers) {
  const outcomes = await Promise.all(items.map((item) => dispatchItem(item, handlers)));
  return collect(outcomes);
}

// Per-item work where output order must match input/edge order and later
// items conceptually build on earlier ones — sequential, not Promise.all.
export async function reduceByType(items, handlers) {
  const outcomes = [];
  for (const item of items) outcomes.push(await dispatchItem(item, handlers));
  return collect(outcomes);
}
