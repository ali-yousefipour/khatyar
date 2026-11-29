// Native reachability is a hint, not an authoritative test of our HTTPS API.
export const mayAttemptNetwork = net => net?.isConnected !== false;
export function connectivityState(net, observation, now = Date.now()) {
  if (!mayAttemptNetwork(net)) return 'offline';
  const age = now - Number(observation?.observed_at);
  const recent = Number.isFinite(age) && age >= 0 && age <= 60000;
  if (recent && observation.ok === true) return 'online';
  if (recent && [0, 429, 502, 503, 504].includes(Number(observation.status))) return 'server';
  if (net?.isInternetReachable === true) return 'online';
  return 'uncertain';
}
export function permissionRetryDelay(error, failures) {
  const advertised = Number(error?.retryAfterMs);
  return Math.max(Math.min(300000, 30000 * Math.pow(2, Math.min(4, Math.max(0, failures - 1)))), Number.isFinite(advertised) ? advertised : 0);
}
export const permissionDenied = error => [401, 403].includes(Number(error?.status));
