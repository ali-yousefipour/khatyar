export function normalizeBssid(value) {
  const raw = String(value || '').trim();
  const match = raw.match(/(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}|(?:[0-9a-f]{4}\.){2}[0-9a-f]{4}|\b[0-9a-f]{12}\b/i);
  return match ? match[0].replace(/[^0-9a-f]/gi, '').toLowerCase() : '';
}

export function isUsableBssid(value) {
  const normalized = normalizeBssid(value);
  return !!normalized && normalized !== '020000000000' && normalized !== '000000000000';
}

export function isWifiCheckinReady(match) {
  const lineId = Number(match?.line_id);
  return Number.isSafeInteger(lineId) && lineId > 0 && isUsableBssid(match?.bssid);
}

export function matchAuthorizedWifi(scanResults, connectedBssid, authorized) {
  const allowed = new Map((Array.isArray(authorized) ? authorized : [])
    .map(item => [normalizeBssid(item?.bssid), item])
    .filter(([bssid]) => isUsableBssid(bssid)));
  const found = [];
  for (const network of (Array.isArray(scanResults) ? scanResults : [])) {
    const bssid = normalizeBssid(network?.BSSID || network?.bssid);
    const item = allowed.get(bssid);
    if (item && isUsableBssid(bssid)) found.push({ ...item, bssid, ssid: String(network?.SSID || ''), level: Number(network?.level ?? -100) });
  }
  if (found.length) return found.sort((a, b) => b.level - a.level)[0];
  const connected = normalizeBssid(connectedBssid);
  const item = allowed.get(connected);
  return item && isUsableBssid(connected) ? { ...item, bssid: connected, ssid: '', level: -1 } : null;
}
