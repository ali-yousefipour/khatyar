// Normalize the legacy primary attachment and the newer report_attachments table.
// A primary attachment duplicated in the table must only be shown once.
const isImage = a => {
  const type = String(a.mime_type || '').toLowerCase();
  const name = String(a.file_name || a.attachment_name || '');
  return type.startsWith('image/') || (!type && /\.(jpe?g|png|webp|gif)$/i.test(name));
};

// Historic rows sometimes store only the relative physical file name.
// Resolve only confined first-party upload paths through the authenticated API.
function reportImageUri(value){
  if(typeof value!=='string')return null;
  const v=value.trim(),relative=v.replace(/^\/+/, '');
  if(/^uploads\/[A-Za-z0-9_./-]+\.(?:jpe?g|png|webp|gif|pdf)$/i.test(relative)&&!relative.split('/').some(x=>!x||x==='.'||x.includes('..')))return '/api/media?path='+encodeURIComponent(relative);
  return v||null;
}
export function reportMedia(report) {
  const r = report || {};
  const extra = (Array.isArray(r.attachments) ? r.attachments : []).filter(Boolean).map(a=>({...a,url:reportImageUri(a.url||a.file_path),thumbnail_url:reportImageUri(a.thumbnail_url||a.thumbnail_path)})).filter(a=>a.url);
  const primary = reportImageUri(r.attachment_url || r.attachment_data || r.attachment_path);
  const primaryName = String(r.attachment_name || '');
  const duplicate = extra.some(a => primaryName && String(a.file_name || '').trim() === primaryName.trim());
  const items = [...extra];
  if (primary && !duplicate) items.unshift({ url: primary, thumbnail_url: primary, file_name: primaryName, mime_type: /\.pdf$/i.test(primaryName) || /^data:application\/pdf/i.test(primary) ? 'application/pdf' : 'image/jpeg' });
  return {
    images: items.filter(isImage).map(a => ({ uri: a.url, thumbnailUri: a.thumbnail_url || a.url, label: a.file_name || null })),
    files: items.filter(a => !isImage(a)).map(a => ({ uri: a.url, label: a.file_name || 'پیوست', mimeType: a.mime_type || '' })),
  };
}
