// Native reachability is a hint, not an authoritative test of our HTTPS API.
export const mayAttemptNetwork = net => net?.isConnected !== false;
export function connectivityState(net, observation, now = Date.now()) {
  if (!mayAttemptNetwork(net)) return 'offline';
  const age = now - Number(observation?.observed_at);
  const recent = Number.isFinite(age) && age >= 0 && age <= 60000;
  if (recent && observation.ok === true) return 'online';
  if (recent && ([0, 408, 429].includes(Number(observation.status)) || Number(observation.status)>=500 && Number(observation.status)<=599)) {
    const last=observation.last_reachable_at, since=observation.failure_since;
    // Recent successful traffic proves that this is not a global outage.
    // Require sustained failures rather than a single failed endpoint or
    // a burst of concurrent requests after a confirmed delivery.
    if(last!=null&&since!=null&&since>=last&&since-last<=30000 &&
       !(Number(observation.failure_count)>=2&&observation.observed_at-since>=5000)) {
      // A rapid burst must not become a sustained outage simply by aging.
      return now-last<=60000||net?.isInternetReachable===true?'online':'uncertain';
    }
    return 'server';
  }
  if (recent && Number(observation.status)>=400 && Number(observation.status)<500) return 'online';
  if (net?.isInternetReachable === true) return 'online';
  return 'uncertain';
}
export function permissionRetryDelay(error, failures) {
  const advertised = Number(error?.retryAfterMs);
  return Math.max(Math.min(300000, 30000 * Math.pow(2, Math.min(4, Math.max(0, failures - 1)))), Number.isFinite(advertised) ? advertised : 0);
}
export const permissionDenied = error => [401, 403].includes(Number(error?.status));
