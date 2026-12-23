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

// Three-way merge per program slot. Absence after a previous sync is a deletion.
export function mergePositions(base, local, remote) {
  const positions = {};
  const conflicts = [];
  for (const id of new Set([...Object.keys(local), ...Object.keys(remote)])) {
    const mine = JSON.stringify(local[id]);
    const cloud = JSON.stringify(remote[id]);
    const prior = JSON.stringify(base[id]);
    const value = mine === prior ? remote[id] : local[id];
    if (mine !== prior && cloud !== prior && mine !== cloud) conflicts.push(id);
    if (value) positions[id] = value;
  }
  return {positions, conflicts};
}
