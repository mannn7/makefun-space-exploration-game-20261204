// log.js — the discovery log: every scan writes one numbered entry.
// The log is the proof of criterion 1: it is drawn big, on the right of the
// screen, in every gameplay frame.
export function createLog() {
  return { entries: [] };
}

/** Append a discovery entry and return it. Numbers run LOG #01, #02, ... */
export function addLogEntry(log, body, day) {
  const entry = {
    n: log.entries.length + 1,
    bodyId: body.id,
    name: body.name,
    resource: body.resource,
    tons: body.tons,
    ark: body.ark,
    day,
  };
  log.entries.push(entry);
  return entry;
}

/** One-line summary of the newest entry, for the HUD ticker. */
export function latestLogLine(log) {
  if (log.entries.length === 0) return 'NO DISCOVERIES YET — FLY TO A NAMED WORLD';
  const e = log.entries[log.entries.length - 1];
  return `LOG #${String(e.n).padStart(2, '0')} — ${e.name}: ${e.resource} ${e.tons}t · DAY ${e.day}`;
}
