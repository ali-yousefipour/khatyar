// Presentation only: replay, ownership checks and delivery order stay in offline.js.
export function isBackgroundQueueItem(item) {
  const path = String(item?.path || '').toLowerCase();
  const body = item?.body || item?.fields || {};
  return /location|background|gps|geolocation|tracking|position/.test(path)
    || (/activity\/telemetry/.test(path) && /gps|location|tracking|position/.test(String(body.kind || '').toLowerCase()));
}
export function userQueueItems(items, userId) {
  return (items || []).filter(item => Number(userId) > 0
    && Number(item.owner_user_id) === Number(userId) && !isBackgroundQueueItem(item));
}
