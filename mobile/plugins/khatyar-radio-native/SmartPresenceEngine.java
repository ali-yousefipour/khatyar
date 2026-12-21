package ir.mashhad.taxicontrol.radio;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Device-only deterministic policy. Wall clock identifies requests; elapsed time measures incidents. */
public final class SmartPresenceEngine {
  public static final long TEN_MIN=600000L, FIX_MAX_AGE=120000L;
  public static final int GPS_OFF=1, OUTSIDE=2, IDLE=4;
  public static final class Signals {
    public long gpsSince=-1,outsideSince=-1,lastFix=-1,lastActivity=-1,lastTick=-1;
    public int latched=0;
    public void tick(long now){
      if(lastTick>now || lastActivity>now){gpsSince=outsideSince=lastFix=-1;lastActivity=now;latched=0;}
      if(lastActivity<0)lastActivity=now;
      lastTick=now;
      if(lastFix<0||now-lastFix>FIX_MAX_AGE)outsideSince=-1;
    }
    public void gps(Boolean enabled,long now){
      if(enabled==null){gpsSince=-1;return;}
      if(enabled){gpsSince=-1;latched&=~GPS_OFF;}
      else {if(gpsSince<0)gpsSince=now;outsideSince=lastFix=-1;}
    }
    // -1 unknown (poor accuracy, unavailable, simulated); 0 confidently inside; 1 confidently outside.
    public void fix(int status,long now){
      if(status<0){outsideSince=lastFix=-1;return;}
      if(status==0){outsideSince=-1;latched&=~OUTSIDE;}
      else if(outsideSince<0||lastFix<0||now-lastFix>FIX_MAX_AGE)outsideSince=now;
      lastFix=now;
    }
    public void activity(long now){lastActivity=now;latched&=~IDLE;}
    public int ready(long now,long idleMs){
      int reasons=0;
      if(gpsSince>=0&&now-gpsSince>=TEN_MIN)reasons|=GPS_OFF;
      if(outsideSince>=0&&lastFix>=0&&now-lastFix<=FIX_MAX_AGE&&now-outsideSince>=TEN_MIN)reasons|=OUTSIDE;
      if(lastActivity>=0&&now-lastActivity>=idleMs)reasons|=IDLE;
      return reasons&~latched;
    }
  }
  public static final class Slot {
    public long ts; public int minutes,reason; public boolean issued,done,notified;
    public Slot(long ts,int minutes){this.ts=ts;this.minutes=minutes;}
    public long end(){return ts+minutes*60L;}
  }
  public static void restore(Slot slot,boolean issued,boolean done,long now){
    // A due request is still actionable until its original deadline.
    slot.done=done||slot.end()<=now;
    slot.issued=issued||slot.done||slot.ts<=now;
  }
  public static Slot active(List<Slot> slots,long now){
    for(Slot s:slots)if(s.issued&&!s.done&&now>=s.ts&&now<s.end())return s;
    return null;
  }
  public static int consumed(List<Slot> slots){int count=0;for(Slot s:slots)if(s.issued)count++;return count;}
  public static void reconcile(List<Slot> slots,List<Slot> proposed,int limit,long now,boolean replaceFuture){
    // Expired planned and issued challenges consume their original allocation.
    for(Slot s:slots)if(!s.issued&&s.end()<=now){s.issued=true;s.done=true;}
    if(replaceFuture)slots.removeIf(s->!s.issued);
    slots.sort(Comparator.comparingLong(x->x.ts));
    int remaining=Math.max(0,limit-consumed(slots));
    for(int i=0;i<slots.size();){Slot s=slots.get(i);if(!s.issued&&remaining--<=0)slots.remove(i);else i++;}
    for(Slot candidate:proposed){
      if(slots.size()>=limit)break;
      if(candidate.ts<now&&!candidate.issued)continue;
      boolean duplicate=false;for(Slot s:slots)if(s.ts==candidate.ts){duplicate=true;break;}
      if(!duplicate)slots.add(candidate);
    }
    slots.sort(Comparator.comparingLong(x->x.ts));
  }
  public static Slot issue(List<Slot> slots,int target,long now,int minutes,int reasons){
    for(Slot s:slots){
      if(!s.issued&&s.end()<=now){s.issued=true;s.done=true;}
      if(s.issued&&s.end()<=now)s.done=true;
    }
    if(active(slots,now)!=null||consumed(slots)>=target)return null;
    slots.sort(Comparator.comparingLong(x->x.ts));
    Slot next=null;for(Slot s:slots)if(!s.issued){next=s;break;}
    if(reasons==0&&(next==null||next.ts>now))return null;
    if(next==null){next=new Slot(now,minutes);slots.add(next);}
    // A risk uses an EXISTING remaining allocation, never a second quota.
    if(reasons!=0){long ts=now;for(Slot s:slots)if(s!=next&&s.ts==ts)return null;next.ts=ts;next.minutes=minutes;}
    next.reason=reasons;next.issued=true;return next;
  }
  public static double circleDistance(double lat,double lon,double centerLat,double centerLon,double radius){
    double p=Math.toRadians(lat),q=Math.toRadians(centerLat),dl=Math.toRadians(lon-centerLon),dp=p-q;
    double h=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(p)*Math.cos(q)*Math.sin(dl/2)*Math.sin(dl/2);
    return 6371000*2*Math.asin(Math.sqrt(Math.max(0,Math.min(1,h))))-radius;
  }
  /** Signed distance to polygon perimeter: negative inside, positive outside. */
  public static double polygonDistance(double lat,double lon,double[][] p){
    boolean inside=false;double nearest=Double.POSITIVE_INFINITY;
    double mx=111195*Math.cos(Math.toRadians(lat)),my=111195;
    for(int i=0,j=p.length-1;i<p.length;j=i++){
      double ay=(p[j][0]-lat)*my,ax=(p[j][1]-lon)*mx,by=(p[i][0]-lat)*my,bx=(p[i][1]-lon)*mx;
      if((ay>0)!=(by>0)&&0<(bx-ax)*(-ay)/(by-ay)+ax)inside=!inside;
      double dx=bx-ax,dy=by-ay,d=dx*dx+dy*dy,t=d==0?0:Math.max(0,Math.min(1,-(ax*dx+ay*dy)/d));
      nearest=Math.min(nearest,Math.hypot(ax+t*dx,ay+t*dy));
    }
    return inside?-nearest:nearest;
  }
  public static int confidence(double signedDistance,double tolerance,double accuracy){
    if(!Double.isFinite(signedDistance)||!Double.isFinite(accuracy)||accuracy<0||accuracy>80)return -1;
    if(signedDistance>tolerance+accuracy)return 1;
    if(signedDistance<=tolerance-accuracy)return 0;
    return -1;
  }
}
