// A response from an unmounted attendance screen must not undo a later write.
// This generation deliberately survives screen unmount/remount.
export const attendanceMutationEpoch = {current:0};
const listeners=new Set();
const attendanceLocks=new Set();
export function acquireAttendanceAction(userId){const key=String(userId||'');if(!key||attendanceLocks.has(key))return null;attendanceLocks.add(key);let released=false;return()=>{if(!released){released=true;attendanceLocks.delete(key);}};}
export function attendanceQueueState(items,userId){const uid=Number(userId);const own=uid?(items||[]).filter(x=>Number(x?.owner_user_id)===uid&&['/my/checkin','/my/checkout'].includes(x.path)):[];return {count:own.length,entry:own.find(x=>x.path==='/my/checkin')||null,exit:own.find(x=>x.path==='/my/checkout')||null};}
export function attendanceActionMode(queue,open){return !queue?'loading':queue.count?'send':open?'out':'in';}
export function subscribeAttendanceChanges(listener){listeners.add(listener);return()=>listeners.delete(listener);}
export function publishAttendanceChange(){
  attendanceMutationEpoch.current++;
  for(const listener of listeners){try{listener();}catch(_) {}}
}

export function retainQueuedOpen(localOpen, pending, userId) {
  return pending&&localOpen?.check_in&&Number(localOpen.owner_user_id)===Number(userId)
    ? localOpen : null;
}

// Unlike cache invalidations, only accepted attendance actions drive audio and radio.
const receiptListeners=new Set();
export function subscribePunch(listener){
  receiptListeners.add(listener);
  return ()=>receiptListeners.delete(listener);
}
export function publishPunch(owner,path,result,uuid){
  if(!owner||!result)return;
  const entry=path==='/my/checkin';
  if(entry&&(result.queued||!result.ok||result.session_closed||!Number(result.id)))return;
  if(!entry&&(path!=='/my/checkout'||!(result.queued||result.ok||result.auto_closed||result.already_closed)))return;
  const audible=!result.queued&&!result.auto_closed&&!result.already_closed;
  const key=path+':'+(entry?result.id:uuid||result.attendance_id||result.check_out)+':'+audible;
  for(const listener of receiptListeners){
    try{listener({owner:Number(owner),entry,audible,key});}catch(_){}
  }
}
