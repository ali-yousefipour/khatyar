package ir.mashhad.taxicontrol.radio;

import android.app.*;
import android.content.*;
import android.location.*;
import android.os.*;
import org.json.*;
import java.util.*;
import java.text.SimpleDateFormat;

/** Android foreground monitor: no HTTP, network requirement, or JS timer. */
public final class SmartPresenceMonitorService extends Service implements LocationListener {
  private static final String PREF="khatyar_smart_presence_v1", KEY="state";
  private static final String CHANNEL="smart_presence_monitor_v1", ALERT="presence_alarm_v2", SILENT="smart_presence_silent_v1";
  private static final int SERVICE_ID=7192, ALERT_ID=7193, WAKE_ID=7194;
  private static final long MAX_SESSION=7*86400L;
  private static SmartPresenceMonitorService instance;
  private final Handler handler=new Handler(Looper.getMainLooper());
  private LocationManager location;
  private PowerManager.WakeLock incidentWake;
  private boolean listening=false;
  private final Runnable poll=()->{tick(null);handler.postDelayed(pollRunnable(),15000L);};
  private Runnable pollRunnable(){return poll;}
  private final BroadcastReceiver providers=new BroadcastReceiver(){@Override public void onReceive(Context c,Intent i){tick(null);}};

  private static JSONObject read(Context c){
    try{return new JSONObject(c.getSharedPreferences(PREF,MODE_PRIVATE).getString(KEY,"{}"));}
    catch(Exception e){return new JSONObject();}
  }
  private static void write(Context c,JSONObject state)throws JSONException{
    if(!c.getSharedPreferences(PREF,MODE_PRIVATE).edit().putString(KEY,state.toString()).commit())
      throw new JSONException("Could not save local smart presence state");
  }
  private static long wall(){return System.currentTimeMillis()/1000L;}
  private static String slot(long ts){
    SimpleDateFormat f=new SimpleDateFormat("HH:mm",Locale.US);f.setTimeZone(TimeZone.getTimeZone("Asia/Tehran"));
    return f.format(new Date(ts*1000L));
  }
  private static String request(JSONObject s,long ts){return "local_"+s.optLong("user_id")+"_"+s.optLong("start_sec")+"_"+ts;}
  private static List<SmartPresenceEngine.Slot> items(JSONArray a,int defaultWindow,boolean importPlan){
    List<SmartPresenceEngine.Slot> result=new ArrayList<>();
    if(a==null)return result;
    for(int i=0;i<a.length()&&i<48;i++){
      JSONObject o=a.optJSONObject(i);if(o==null)continue;long ts=o.optLong("ts");if(ts<=0)continue;
      SmartPresenceEngine.Slot x=new SmartPresenceEngine.Slot(ts,Math.max(3,Math.min(10,o.optInt("window_minutes",defaultWindow))));
      if(importPlan)SmartPresenceEngine.restore(x,o.optBoolean("issued"),o.optBoolean("done"),wall());
      else {x.issued=o.optBoolean("issued");x.done=o.optBoolean("done");}
      x.notified=o.optBoolean("notified");x.reason=o.optInt("reason");result.add(x);
    }
    return result;
  }
  private static JSONObject item(JSONObject s,SmartPresenceEngine.Slot x)throws JSONException{
    return new JSONObject().put("ts",x.ts).put("slot",slot(x.ts)).put("request_id",request(s,x.ts))
      .put("window_minutes",x.minutes).put("issued",x.issued).put("done",x.done).put("notified",x.notified).put("reason",x.reason);
  }
  private static void saveItems(JSONObject s,List<SmartPresenceEngine.Slot> plans)throws JSONException{
    JSONArray a=new JSONArray();for(SmartPresenceEngine.Slot x:plans)a.put(item(s,x));s.put("items",a);
  }
  private static SmartPresenceEngine.Signals signals(JSONObject s){
    SmartPresenceEngine.Signals a=new SmartPresenceEngine.Signals();JSONObject v=s.optJSONObject("signals");
    if(v!=null){a.gpsSince=v.optLong("gps",-1);a.outsideSince=v.optLong("out",-1);a.lastFix=v.optLong("fix",-1);a.lastActivity=v.optLong("activity",-1);a.lastTick=v.optLong("tick",-1);a.latched=v.optInt("latched");}
    return a;
  }
  private static void saveSignals(JSONObject s,SmartPresenceEngine.Signals a)throws JSONException{
    s.put("signals",new JSONObject().put("gps",a.gpsSince).put("out",a.outsideSince).put("fix",a.lastFix)
      .put("activity",a.lastActivity).put("tick",a.lastTick).put("latched",a.latched));
  }
  private static JSONObject snapshot(JSONObject s)throws JSONException{
    JSONObject copy=new JSONObject(s.toString());
    // JS needs only challenge IDs and timestamps; do not copy geofence data back.
    copy.remove("fences");copy.remove("signals");
    SmartPresenceEngine.Slot active=SmartPresenceEngine.active(items(s.optJSONArray("items"),s.optInt("window",3),false),wall());
    copy.put("active",s.optBoolean("enabled")&&active!=null?item(s,active):JSONObject.NULL);
    return copy;
  }
  public static String configure(Context c,String raw)throws Exception{
    JSONObject cfg=new JSONObject(raw);long user=cfg.optLong("user_id"),start=cfg.optLong("start_sec"),now=wall();
    if(user<=0||start<=0||start>now+5||now-start>=MAX_SESSION)throw new IllegalArgumentException("Invalid smart attendance session");
    JSONObject old=read(c);boolean same=old.optLong("user_id")==user&&old.optLong("start_sec")==start;
    if(!same&&old.optLong("user_id")>0){((NotificationManager)c.getSystemService(NOTIFICATION_SERVICE)).cancel(ALERT_ID);if(old.optBoolean("enabled"))PresenceAlarmService.stop(c);}
    JSONObject s=same?old:new JSONObject();
    int limit=Math.max(0,Math.min(24,cfg.optInt("target_count",6))),window=Math.max(3,Math.min(10,cfg.optInt("window",3)));
    boolean changed=!same||s.optInt("target_count")!=limit||s.optInt("window")!=window||!s.optBoolean("enabled");
    s.put("enabled",true).put("user_id",user).put("start_sec",start).put("target_count",limit).put("window",window)
      .put("idle_minutes",Math.max(10,Math.min(180,cfg.optInt("idle_minutes",30)))).put("alarm",cfg.optBoolean("alarm",true))
      .put("tolerance",Math.max(0,Math.min(500,cfg.optDouble("tolerance",0))))
      .put("fences",cfg.optJSONArray("fences")!=null?cfg.optJSONArray("fences"):new JSONArray());
    List<SmartPresenceEngine.Slot> planned=items(s.optJSONArray("items"),window,false);
    List<SmartPresenceEngine.Slot> proposal=items(cfg.optJSONArray("items"),window,true);
    proposal.removeIf(x->x.ts<start||x.ts>=start+MAX_SESSION);
    if(changed||planned.size()<limit){
      if(!same)planned.clear();
      // Retain already-issued/expired records across refreshes and mode switches.
      SmartPresenceEngine.reconcile(planned,proposal,limit,now,changed);
    }
    saveItems(s,planned);SmartPresenceEngine.Signals sig=signals(s);sig.tick(SystemClock.elapsedRealtime());saveSignals(s,sig);
    write(c,s);
    if(limit==0){stop(c,user);return snapshot(read(c)).toString();}
    if(instance==null){
      Intent i=new Intent(c,SmartPresenceMonitorService.class);
      if(Build.VERSION.SDK_INT>=26)c.startForegroundService(i);else c.startService(i);
    }else instance.tick(null);
    return snapshot(read(c)).toString();
  }
  public static String get(Context c,long user)throws Exception{
    JSONObject s=read(c);return s.optLong("user_id")==user?snapshot(s).toString():"{}";
  }
  public static void activity(Context c,long user){
    try{JSONObject s=read(c);if(!s.optBoolean("enabled")||s.optLong("user_id")!=user)return;
      SmartPresenceEngine.Signals a=signals(s);a.activity(SystemClock.elapsedRealtime());saveSignals(s,a);write(c,s);
    }catch(Exception ignored){}
  }
  public static void acknowledge(Context c,long user,String id,boolean finished){
    try{JSONObject s=read(c);if(s.optLong("user_id")!=user)return;List<SmartPresenceEngine.Slot> plan=items(s.optJSONArray("items"),s.optInt("window",3),false);
      for(SmartPresenceEngine.Slot x:plan)if(request(s,x.ts).equals(id)){if(finished)x.done=true;x.notified=true;saveItems(s,plan);write(c,s);
        ((NotificationManager)c.getSystemService(NOTIFICATION_SERVICE)).cancel(ALERT_ID);break;}
    }catch(Exception ignored){}
  }
  public static String stop(Context c,long user)throws Exception{
    JSONObject s=read(c);if(user>0&&s.optLong("user_id")!=user)return "{}";
    boolean hadActive=s.optBoolean("enabled")&&SmartPresenceEngine.active(items(s.optJSONArray("items"),s.optInt("window",3),false),wall())!=null;
    s.put("enabled",false);s.remove("fences");s.remove("signals");write(c,s);
    ((NotificationManager)c.getSystemService(NOTIFICATION_SERVICE)).cancel(ALERT_ID);
    if(hadActive)PresenceAlarmService.stop(c);
    cancelWake(c);c.stopService(new Intent(c,SmartPresenceMonitorService.class));return snapshot(s).toString();
  }
  private static PendingIntent wakeIntent(Context c){
    return PendingIntent.getBroadcast(c,WAKE_ID,new Intent(c,WakeReceiver.class),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  }
  private static void cancelWake(Context c){((AlarmManager)c.getSystemService(ALARM_SERVICE)).cancel(wakeIntent(c));}
  public static final class WakeReceiver extends BroadcastReceiver{
    @Override public void onReceive(Context c,Intent i){
      JSONObject state=read(c);long now=wall();
      if(!state.optBoolean("enabled")||now<state.optLong("start_sec")||now-state.optLong("start_sec")>=MAX_SESSION)return;
      // BOOT_COMPLETED and local alarm wakeups resume only the current open ledger.
      if(instance!=null){instance.tick(null);return;}
      try{Intent service=new Intent(c,SmartPresenceMonitorService.class);
        if(Build.VERSION.SDK_INT>=26)c.startForegroundService(service);else c.startService(service);
      }catch(Exception ignored){}
    }
  }
  private void wakeAt(long elapsed){
    AlarmManager am=(AlarmManager)getSystemService(ALARM_SERVICE);
    long at=Math.max(SystemClock.elapsedRealtime()+1000,elapsed);
    try{if(Build.VERSION.SDK_INT<31||am.canScheduleExactAlarms())am.setExactAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,at,wakeIntent(this));
      else am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,at,wakeIntent(this));}
    catch(Exception e){am.setAndAllowWhileIdle(AlarmManager.ELAPSED_REALTIME_WAKEUP,at,wakeIntent(this));}
  }
  private Notification.Builder builder(String channel){
    return Build.VERSION.SDK_INT>=26?new Notification.Builder(this,channel):new Notification.Builder(this);
  }
  private PendingIntent launch(){
    Intent i=getPackageManager().getLaunchIntentForPackage(getPackageName());
    return i==null?null:PendingIntent.getActivity(this,ALERT_ID,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
  }
  @Override public void onCreate(){
    super.onCreate();instance=this;location=(LocationManager)getSystemService(LOCATION_SERVICE);
    IntentFilter f=new IntentFilter(LocationManager.PROVIDERS_CHANGED_ACTION);
    if(Build.VERSION.SDK_INT>=33)registerReceiver(providers,f,Context.RECEIVER_NOT_EXPORTED);else registerReceiver(providers,f);
    PowerManager p=(PowerManager)getSystemService(POWER_SERVICE);incidentWake=p.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK,"Khatyar:SmartPresenceIncident");incidentWake.setReferenceCounted(false);
  }
  @Override public int onStartCommand(Intent intent,int flags,int id){
    try{
      NotificationManager nm=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);
      if(Build.VERSION.SDK_INT>=26){
        NotificationChannel channel=new NotificationChannel(CHANNEL,"پایش صحت‌سنجی هوشمند",NotificationManager.IMPORTANCE_LOW);channel.setSound(null,null);nm.createNotificationChannel(channel);
        NotificationChannel silent=new NotificationChannel(SILENT,"صحت‌سنجی بدون صدا",NotificationManager.IMPORTANCE_HIGH);silent.setSound(null,null);nm.createNotificationChannel(silent);
        if(nm.getNotificationChannel(ALERT)==null){
          NotificationChannel a=new NotificationChannel(ALERT,"هشدار صحت‌سنجی حضور",NotificationManager.IMPORTANCE_HIGH);
          int sound=getResources().getIdentifier("presence_validation_alert","raw",getPackageName());
          if(sound!=0)a.setSound(android.net.Uri.parse("android.resource://"+getPackageName()+"/"+sound),new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_NOTIFICATION_EVENT).build());
          a.enableVibration(true);nm.createNotificationChannel(a);
        }
      }
      startForeground(SERVICE_ID,builder(CHANNEL).setSmallIcon(getApplicationInfo().icon).setContentTitle("خطیار | صحت‌سنجی هوشمند").setContentText("پایش محلی تا ثبت خروج (بدون نیاز به اینترنت)").setOngoing(true).setContentIntent(launch()).build());
    }catch(Exception error){stopSelf();return START_NOT_STICKY;}
    if(!read(this).optBoolean("enabled")){stopSelf();return START_NOT_STICKY;}
    try{if(!listening){location.requestLocationUpdates(LocationManager.GPS_PROVIDER,45000L,0f,this,Looper.getMainLooper());listening=true;}}catch(Exception ignored){}
    handler.removeCallbacks(poll);tick(null);handler.postDelayed(poll,15000L);return START_STICKY;
  }
  @Override public void onLocationChanged(Location fix){tick(fix);}
  @Override public void onProviderDisabled(String provider){tick(null);}
  @Override public void onProviderEnabled(String provider){tick(null);}
  @Override public void onStatusChanged(String provider,int status,Bundle extras){}
  private int classify(JSONObject s,Location fix){
    if(fix==null||!fix.hasAccuracy()||fix.isFromMockProvider()||fix.getAccuracy()>80)return -1;
    if(SystemClock.elapsedRealtime()-fix.getElapsedRealtimeNanos()/1000000L>SmartPresenceEngine.FIX_MAX_AGE)return -1;
    JSONArray fences=s.optJSONArray("fences");if(fences==null||fences.length()==0)return -1;
    double d=Double.POSITIVE_INFINITY;boolean any=false;
    for(int i=0;i<fences.length();i++){
      try{
        JSONObject g=fences.getJSONObject(i);JSONArray p=g.optJSONArray("polygon");double value;
        if(p!=null&&p.length()>=3){double[][] coords=new double[p.length()][2];for(int j=0;j<p.length();j++){JSONArray pt=p.getJSONArray(j);coords[j][0]=pt.getDouble(0);coords[j][1]=pt.getDouble(1);}value=SmartPresenceEngine.polygonDistance(fix.getLatitude(),fix.getLongitude(),coords);}
        else value=SmartPresenceEngine.circleDistance(fix.getLatitude(),fix.getLongitude(),g.getDouble("center_lat"),g.getDouble("center_lng"),g.getDouble("radius_m"));
        if(Double.isFinite(value)){any=true;d=Math.min(d,value);}
      }catch(Exception ignored){}
    }
    return any?SmartPresenceEngine.confidence(d,s.optDouble("tolerance",0),fix.getAccuracy()):-1;
  }
  private void alert(JSONObject s,SmartPresenceEngine.Slot active){
    try{
      String reason=(active.reason&SmartPresenceEngine.GPS_OFF)!=0?"GPS بیش از ۱۰ دقیقه خاموش بوده است.":(active.reason&SmartPresenceEngine.OUTSIDE)!=0?"خروج طولانی از محدوده خطوط مجاز.":(active.reason&SmartPresenceEngine.IDLE)!=0?"مدت زیادی از برنامه استفاده نشده است.":"نوبت صحت‌سنجی حضور فرا رسیده است.";
      Notification.Builder b=builder(s.optBoolean("alarm",true)?ALERT:SILENT).setSmallIcon(getApplicationInfo().icon).setContentTitle("صحت‌سنجی هوشمند حضور").setContentText(reason+" برنامه را باز کنید.").setAutoCancel(true).setContentIntent(launch()).setPriority(Notification.PRIORITY_HIGH);
      ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).notify(ALERT_ID,b.build());
      if(s.optBoolean("alarm",true))try{PresenceAlarmService.start(this,active.end()*1000L);}catch(Exception ignored){}
    }catch(Exception ignored){}
  }
  private void tick(Location fix){
    try{
      JSONObject s=read(this);long now=wall(),mono=SystemClock.elapsedRealtime();
      if(!s.optBoolean("enabled")||now<s.optLong("start_sec")||now-s.optLong("start_sec")>=MAX_SESSION||s.optInt("target_count")==0){stop(this,s.optLong("user_id"));return;}
      SmartPresenceEngine.Signals sig=signals(s);sig.tick(mono);Boolean gps=null;
      try{gps=location.isProviderEnabled(LocationManager.GPS_PROVIDER);}catch(Exception ignored){}
      sig.gps(gps,mono);
      if(Boolean.TRUE.equals(gps)&&fix!=null)sig.fix(classify(s,fix),mono);
      if(Boolean.TRUE.equals(gps)&&!listening)try{location.requestLocationUpdates(LocationManager.GPS_PROVIDER,45000L,0f,this,Looper.getMainLooper());listening=true;}catch(Exception ignored){}
      int window=s.optInt("window",3),limit=s.optInt("target_count"),idle=s.optInt("idle_minutes",30);
      List<SmartPresenceEngine.Slot> plans=items(s.optJSONArray("items"),window,false);
      int reasons=sig.ready(mono,idle*60000L);
      SmartPresenceEngine.Slot issued=SmartPresenceEngine.issue(plans,limit,now,window,reasons);
      if(issued!=null)sig.latched|=reasons;
      SmartPresenceEngine.Slot active=SmartPresenceEngine.active(plans,now);
      boolean notify=active!=null&&!active.notified;
      if(notify)active.notified=true;
      saveItems(s,plans);saveSignals(s,sig);write(this,s); // durable BEFORE alert
      if(notify)alert(s,active);
      if(active==null)((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).cancel(ALERT_ID);
      long next=mono+Math.max(1000L,(s.optLong("start_sec")+MAX_SESSION-now)*1000L);
      if(active!=null)next=Math.min(next,mono+Math.max(1000,(active.end()-now)*1000L));
      else if(SmartPresenceEngine.consumed(plans)<limit){
        for(SmartPresenceEngine.Slot q:plans)if(!q.issued)next=Math.min(next,mono+Math.max(1000,(q.ts-now)*1000));
        if(sig.gpsSince>=0&&(sig.latched&SmartPresenceEngine.GPS_OFF)==0)next=Math.min(next,sig.gpsSince+SmartPresenceEngine.TEN_MIN);
        if(sig.outsideSince>=0&&(sig.latched&SmartPresenceEngine.OUTSIDE)==0)next=Math.min(next,sig.outsideSince+SmartPresenceEngine.TEN_MIN);
        if((sig.latched&SmartPresenceEngine.IDLE)==0)next=Math.min(next,sig.lastActivity+idle*60000L);
      }
      wakeAt(next);
      // A bounded wake lock protects the ten-minute GPS-off incident even
      // when the provider stops delivering location callbacks on a sleeping phone.
      boolean waiting=active==null&&SmartPresenceEngine.consumed(plans)<limit&&sig.gpsSince>=0
        &&(sig.latched&SmartPresenceEngine.GPS_OFF)==0&&mono-sig.gpsSince<SmartPresenceEngine.TEN_MIN;
      if(waiting&&!incidentWake.isHeld())incidentWake.acquire(Math.max(1000,SmartPresenceEngine.TEN_MIN-(mono-sig.gpsSince)+30000));
      else if(!waiting&&incidentWake.isHeld())incidentWake.release();
    }catch(Exception ignored){}
  }
  @Override public void onDestroy(){
    handler.removeCallbacksAndMessages(null);try{unregisterReceiver(providers);}catch(Exception ignored){}
    try{if(location!=null)location.removeUpdates(this);}catch(Exception ignored){}
    if(incidentWake!=null&&incidentWake.isHeld())incidentWake.release();instance=null;stopForeground(true);super.onDestroy();
  }
  @Override public IBinder onBind(Intent intent){return null;}
}
