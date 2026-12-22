// Missing remote records never silently erase previously logged sessions.
// An absent local record can result from a local restore or fresh installation.
function meaningful(record) {
  return record && (record.done || Object.keys(record.results).length ||
    Object.keys(record.sides || {}).length ||
    Object.keys(record).some(k => !["done", "results", "sides"].includes(k)));
}
export function reconcile(base, local, remote) {
  const result = {...remote};
  const conflicts = [];
  for (const [id, value] of Object.entries(local)) {
    if (!meaningful(value)) continue;
    const previous = JSON.stringify(base[id]);
    const mine = JSON.stringify(value);
    const cloud = JSON.stringify(remote[id]);
    if (mine === cloud) continue;
    if (cloud === previous || !meaningful(remote[id])) result[id] = value;
    else if (mine !== previous) conflicts.push(id);
  }
  return {result, conflicts};
}
