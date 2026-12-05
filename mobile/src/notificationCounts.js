import {expiryNoticeEnabled} from './expiryDisplayPreferences';

export function notificationUnreadCount(data,preferences){
  const items=Array.isArray(data?.items)?data.items:[];
  const isUnread=item=>!item.is_read||item.is_read==='0';
  const listed=items.filter(isUnread).length;
  const count=Number(data?.unread);
  const total=Number.isFinite(count)?Math.max(0,count):listed;
  const hidden=items.filter(item=>isUnread(item)&&!expiryNoticeEnabled(item,preferences)).length;
  return Math.max(0,total-hidden);
}
