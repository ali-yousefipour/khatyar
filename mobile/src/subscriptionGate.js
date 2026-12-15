export const SUBSCRIPTION_STATUS_CACHE_MS = 5 * 60 * 1000;
export const SUBSCRIPTION_OFFLINE_TTL_MS = 24 * 60 * 60 * 1000;

export function normalizeSubscriptionStatus(value) {
  const status=value?.subscription??value;
  if(!status||typeof status!=='object'||typeof status.enabled!=='boolean')return null;
  if(status.enabled&&typeof status.active!=='boolean')return null;
  return status;
}

export function subscriptionSnapshotSavedAt(snapshot) {
  const savedAt=Number(snapshot?.savedAt);
  if(Number.isFinite(savedAt)&&savedAt>0)return savedAt;
  const legacy=Date.parse(String(snapshot?.server_time??''));
  return Number.isFinite(legacy)&&legacy>0?legacy:0;
}

export function isSubscriptionSnapshotUsable(snapshot,now=Date.now(),maxAgeMs=SUBSCRIPTION_STATUS_CACHE_MS) {
  if(!normalizeSubscriptionStatus(snapshot?.subscription))return false;
  const savedAt=subscriptionSnapshotSavedAt(snapshot),age=now-savedAt;
  return Number.isFinite(savedAt)&&savedAt>0&&age>=0&&age<=maxAgeMs;
}

export function subscriptionAllowsAccess(value) {
  const status=normalizeSubscriptionStatus(value);
  return !!status&&(!status.enabled||status.active===true);
}
