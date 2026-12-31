// Native reachability is a hint, not an authoritative test of our HTTPS API.
export const mayAttemptNetwork = net => net?.isConnected !== false;
export function connectivityState(net, observation, now = Date.now()) {
  if (!mayAttemptNetwork(net)) return 'offline';
  const age = now - Number(observation?.observed_at);
  const recent = Number.isFinite(age) && age >= 0 && age <= 60000;
  if (recent && observation.ok === true) return 'online';
  if (recent && ([0, 408, 429].includes(Number(observation.status)) || Number(observation.status)>=500 && Number(observation.status)<=599)) {
    const last=Number(observation.last_reachable_at), since=Number(observation.failure_since);
    const sustained=Number(observation.failure_count)>=2&&Number.isFinite(since)&&
      Number(observation.observed_at)-since>=5000;
    // One timeout, 429, or 5xx from a single endpoint is not enough to show
    // a server outage. Require separate failed observations across five
    // seconds; otherwise prefer the native reachability hint and stay quiet
    // when the device recently reached any API route successfully.
    if(sustained)return 'server';
    if(Number.isFinite(last)&&now>=last&&now-last<=60000)return 'online';
    return net?.isInternetReachable===true?'online':'uncertain';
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
