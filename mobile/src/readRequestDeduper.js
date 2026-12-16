export function normalizeReadPath(path) {
  const value = String(path ?? '');
  const queryAt = value.indexOf('?');
  if (queryAt < 0) return value;
  const pathname = value.slice(0, queryAt);
  try {
    const params = new URLSearchParams(value.slice(queryAt + 1));
    params.sort();
    const query = params.toString();
    return query ? `${pathname}?${query}` : pathname;
  } catch (_) {
    return value;
  }
}

export function createSingleFlight() {
  const inflight = new Map();
  return (key, operation) => {
    const flightKey = String(key);
    const existing = inflight.get(flightKey);
    if (existing) return existing;
    const task = Promise.resolve().then(operation);
    inflight.set(flightKey, task);
    task.finally(() => {
      if (inflight.get(flightKey) === task) inflight.delete(flightKey);
    }).catch(() => {});
    return task;
  };
}