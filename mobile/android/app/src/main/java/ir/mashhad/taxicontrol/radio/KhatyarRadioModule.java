package ir.mashhad.taxicontrol.radio;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import androidx.annotation.NonNull;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import java.io.File;
import org.json.JSONObject;

public final class KhatyarRadioModule extends ReactContextBaseJavaModule {
  public static final String EVENT_PTT="khatyarRadioPTT";
  public static final String EVENT_TOKEN_REFRESHED="khatyarRadioTokenRefreshed";
  public static final String ACTION_TOKEN_REFRESHED="ir.mashhad.taxicontrol.radio.TOKEN_REFRESHED";
  public static final String ACTION_PTT="ir.mashhad.taxicontrol.radio.PTT";
  private final ReactApplicationContext context;
  private static volatile ReactApplicationContext sharedContext;
  private OutgoingRadioRecorder outgoingRecorder;
  private final BroadcastReceiver receiver=new BroadcastReceiver(){@Override public void onReceive(Context c,Intent i){if(ACTION_TOKEN_REFRESHED.equals(i.getAction())){WritableMap map=Arguments.createMap();map.putString("access",i.getStringExtra("access"));map.putString("refresh",i.getStringExtra("refresh"));emit(EVENT_TOKEN_REFRESHED,map);return;}if(!ACTION_PTT.equals(i.getAction()))return;WritableMap map=Arguments.createMap();map.putString("source",i.getStringExtra("source"));map.putBoolean("down",i.getBooleanExtra("down",false));emit(EVENT_PTT,map);}};
  public KhatyarRadioModule(ReactApplicationContext context){super(context);this.context=context;sharedContext=context;IntentFilter f=new IntentFilter(ACTION_PTT);f.addAction(ACTION_TOKEN_REFRESHED);if(Build.VERSION.SDK_INT>=33)context.registerReceiver(receiver,f,Context.RECEIVER_NOT_EXPORTED);else context.registerReceiver(receiver,f);}
  @NonNull @Override public String getName(){return "KhatyarRadio";}
  @ReactMethod public void startPresenceAlarm(double deadlineMs,Promise promise){try{PresenceAlarmService.start(context,(long)deadlineMs);promise.resolve(true);}catch(Exception error){promise.resolve(false);}}
  @ReactMethod public void stopPresenceAlarm(){PresenceAlarmService.stop(context);}
  @ReactMethod public void configureSmartPresence(String payload,Promise promise){context.runOnUiQueueThread(()->{try{promise.resolve(SmartPresenceMonitorService.configure(context,payload));}catch(Exception e){promise.reject("SMART_PRESENCE",e);}});}
  @ReactMethod public void readSmartPresence(double user,Promise promise){context.runOnUiQueueThread(()->{try{promise.resolve(SmartPresenceMonitorService.get(context,(long)user));}catch(Exception e){promise.reject("SMART_PRESENCE",e);}});}
  @ReactMethod public void stopSmartPresence(double user,Promise promise){context.runOnUiQueueThread(()->{try{promise.resolve(SmartPresenceMonitorService.stop(context,(long)user));}catch(Exception e){promise.reject("SMART_PRESENCE",e);}});}
  @ReactMethod public void smartPresenceActivity(double user){context.runOnUiQueueThread(()->SmartPresenceMonitorService.activity(context,(long)user));}
  @ReactMethod public void acknowledgeSmartPresence(double user,String request,boolean finished){context.runOnUiQueueThread(()->SmartPresenceMonitorService.acknowledge(context,(long)user,request,finished));}
  private void emit(String name,WritableMap data){try{context.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit(name,data);}catch(Throwable ignored){}}
  public static void emitPhysicalPtt(String action,String source){try{ReactApplicationContext c=sharedContext;if(c==null)return;WritableMap map=Arguments.createMap();map.putString("source",source);map.putBoolean("down","down".equals(action));map.putDouble("timestamp",System.currentTimeMillis());c.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class).emit(EVENT_PTT,map);}catch(Throwable ignored){}}
  @ReactMethod public void addListener(String eventName){}
  @ReactMethod public void removeListeners(double count){}
  @ReactMethod public void isPlaybackActive(Promise promise){try{promise.resolve(context.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).getBoolean("playbackActive",false));}catch(Throwable e){promise.resolve(false);}}
  @ReactMethod public void getAmplification(Promise promise){try{int gain=KhatyarRadioService.clampGainMb(context.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).getInt("amplificationGainMb",600));promise.resolve(gain/100.0);}catch(Throwable e){promise.resolve(6.0);}}
  @ReactMethod public void setVolumePttEnabled(boolean enabled,Promise promise){try{context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putBoolean("volumePttEnabled",enabled).apply();promise.resolve(enabled);}catch(Throwable e){promise.reject("RADIO_VOLUME_PTT",e);}}
  @ReactMethod public void getVolumePttEnabled(Promise promise){try{promise.resolve(context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).getBoolean("volumePttEnabled",false));}catch(Throwable e){promise.resolve(false);}}
  @ReactMethod public void setListenAll(boolean enabled,Promise promise){try{context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putBoolean("listenAll",enabled).apply();promise.resolve(true);}catch(Throwable e){promise.reject("RADIO_NATIVE",e);}}
  @ReactMethod public void startOutgoingRecording(Promise promise){try{if(outgoingRecorder!=null)throw new IllegalStateException("رادیو در حال ضبط است.");outgoingRecorder=new OutgoingRadioRecorder(context,context.getCacheDir(),null);outgoingRecorder.start();promise.resolve(true);}catch(Throwable e){outgoingRecorder=null;promise.reject("RADIO_RECORD",e);}}
  @ReactMethod public void stopOutgoingRecording(Promise promise){final OutgoingRadioRecorder recorder=outgoingRecorder;outgoingRecorder=null;if(recorder==null){promise.resolve(null);return;}new Thread(()->{try{String path=recorder.stopBlocking(10000L);if(path==null||path.isEmpty())throw new IllegalStateException("فایل صوتی ساخته نشد.");WritableMap result=Arguments.createMap();result.putString("uri",android.net.Uri.fromFile(new File(path)).toString());result.putString("path",path);promise.resolve(result);}catch(Throwable e){promise.reject("RADIO_RECORD",e);}}, "KhatyarRadioStopRecorder").start();}
  @ReactMethod public void playRadioEffect(String kind,Promise promise){try{RadioSfxPlayer.play(context,kind==null?"":kind,played->promise.resolve(played));}catch(RuntimeException e){promise.reject("RADIO_SFX",e);}}
  @ReactMethod public void setMaxMediaVolume(Promise promise){try{android.media.AudioManager am=(android.media.AudioManager)context.getSystemService(Context.AUDIO_SERVICE);if(am==null)throw new IllegalStateException("AudioManager unavailable");int max=am.getStreamMaxVolume(android.media.AudioManager.STREAM_MUSIC);if(max>0)am.setStreamVolume(android.media.AudioManager.STREAM_MUSIC,max,0);promise.resolve(max);}catch(Throwable e){promise.reject("RADIO_VOLUME",e);}}
  @ReactMethod public void setAmplification(double db,Promise promise){try{int gain=KhatyarRadioService.clampGainMb((int)Math.round(db*100.0));context.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putInt("amplificationGainMb",gain).apply();promise.resolve(gain/100.0);}catch(Throwable e){promise.reject("RADIO_AMPLIFIER",e);}}

  @ReactMethod public void setUserInfo(String fullName,String role,String shiftStartedAt,Promise promise){try{Context app=context.getApplicationContext();android.content.SharedPreferences p=app.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE);p.edit().putString("userName",fullName==null?"":fullName.trim()).putString("userRole",role==null?"":role.trim()).putString("shiftStartedAt",shiftStartedAt==null?"":shiftStartedAt.trim()).apply();if(p.getBoolean("enabled",false)&&p.getLong("channelId",0L)>0L&&!p.getString("token","").isEmpty()){Intent refresh=new Intent(app,KhatyarRadioService.class).setAction(KhatyarRadioService.ACTION_REFRESH_NOTIFICATION);if(Build.VERSION.SDK_INT>=26)app.startForegroundService(refresh);else app.startService(refresh);}promise.resolve(true);}catch(Throwable e){promise.reject("RADIO_NATIVE",e);}}
  @ReactMethod public void setChannelInfo(double channelId,String channelName,Promise promise){try{context.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putLong("channelId",(long)channelId).putString("channelName",channelName==null?"":channelName.trim()).apply();promise.resolve(true);}catch(Throwable e){promise.reject("RADIO_NATIVE",e);}}
  @ReactMethod public void configure(String token,String refreshToken,String baseUrl,double userId,double channelId,boolean enabled,double lastMessageId,boolean listenAll,Promise promise){
    try{synchronized(KhatyarRadioService.class){
      Context app=context.getApplicationContext();android.content.SharedPreferences preferences=app.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE);
      boolean changed=preferences.getLong("channelId",0L)!=(long)channelId||preferences.getLong("userId",0L)!=(long)userId||preferences.getBoolean("listenAll",false)!=listenAll||(!preferences.getBoolean("enabled",false)&&enabled);
      android.content.SharedPreferences.Editor editor=preferences.edit().putString("token",token==null?"":token).putString("refreshToken",refreshToken==null?"":refreshToken).putString("baseUrl",baseUrl==null?"":baseUrl).putLong("userId",(long)userId).putLong("channelId",(long)channelId).putBoolean("enabled",enabled).putBoolean("listenAll",listenAll);
      if(changed)editor.putLong("lastId",Math.max(0L,(long)lastMessageId)).putBoolean("initialized",false).putLong("sessionVersion",preferences.getLong("sessionVersion",0L)+1L);
      editor.apply();
      if(changed)app.stopService(new Intent(app,KhatyarRadioService.class));
      if(enabled&&channelId>0&&token!=null&&!token.isEmpty()){Intent intent=new Intent(app,KhatyarRadioService.class);if(Build.VERSION.SDK_INT>=26)app.startForegroundService(intent);else app.startService(intent);}else app.stopService(new Intent(app,KhatyarRadioService.class));
      promise.resolve(true);
    }}catch(Throwable error){promise.reject("RADIO_NATIVE",error);}
  }
  @ReactMethod public void updateRuntimeConfig(String payload,Promise promise){
    try{
      JSONObject config=new JSONObject(payload==null?"{}":payload);
      boolean enabled=config.optBoolean("radio.feature.enabled",false);
      int min=config.optInt("radio.poll_interval_min_sec",30),max=config.optInt("radio.poll_interval_max_sec",60);
      if(min<15||min>300||max<30||max>600||min>=max)throw new IllegalArgumentException("Invalid radio poll range");
      int[] hours=config.optJSONArray("protected_windows.attendance_hours")==null?new int[]{7,9,13,14,17,21,23}:new int[config.getJSONArray("protected_windows.attendance_hours").length()];
      for(int i=0;i<hours.length;i++){hours[i]=config.getJSONArray("protected_windows.attendance_hours").getInt(i);if(hours[i]<0||hours[i]>23)throw new IllegalArgumentException("Invalid protected hour");}
      if(hours.length==0)throw new IllegalArgumentException("Protected hours cannot be empty");
      int margin=config.optInt("protected_windows.margin_minutes",15);if(margin<0||margin>60)throw new IllegalArgumentException("Invalid protected margin");
      Context app=context.getApplicationContext();app.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putString("runtimeConfig",config.toString()).apply();
      promise.resolve(true);
    }catch(Throwable error){promise.reject("RADIO_CONFIG",error);}
  }
  @ReactMethod public void getProtectedWindowSkips(Promise promise){try{android.content.SharedPreferences prefs=context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE);promise.resolve((double)Math.max(0L,prefs.getLong("protectedWindowSkips",0L)));}catch(Throwable error){promise.resolve(0);}}
  @ReactMethod public void clearProtectedWindowSkips(){try{context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putLong("protectedWindowSkips",0L).apply();}catch(Throwable ignored){}}
  @ReactMethod public void stop(Promise promise){try{synchronized(KhatyarRadioService.class){Context app=context.getApplicationContext();android.content.SharedPreferences preferences=app.getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE);preferences.edit().putBoolean("enabled",false).putLong("sessionVersion",preferences.getLong("sessionVersion",0L)+1L).apply();app.stopService(new Intent(app,KhatyarRadioService.class));promise.resolve(true);}}catch(Throwable error){promise.reject("RADIO_NATIVE",error);}}
  @ReactMethod public void getStoredTokens(Promise promise){try{android.content.SharedPreferences p=context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE);WritableMap map=Arguments.createMap();map.putBoolean("enabled",p.getBoolean("enabled",false));map.putString("accessToken",p.getString("token",""));map.putString("refreshToken",p.getString("refreshToken",""));map.putDouble("userId",(double)p.getLong("userId",0L));promise.resolve(map);}catch(Throwable e){promise.resolve(null);}}
  @ReactMethod public void openBatteryOptimizationSettings(Promise promise){
    try{
      Intent intent=new Intent(android.provider.Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS);
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      context.startActivity(intent);promise.resolve(true);
    }catch(Throwable error){
      try{
        Intent intent=new Intent(android.provider.Settings.ACTION_APPLICATION_DETAILS_SETTINGS,
          android.net.Uri.parse("package:"+context.getPackageName()));
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);context.startActivity(intent);promise.resolve(true);
      }catch(Throwable fallback){promise.reject("RADIO_BATTERY_SETTINGS",fallback);}
    }
  }
  @ReactMethod public void claimJsPoll(Promise promise){promise.resolve((double)KhatyarRadioService.claimJsPoll());}
  @ReactMethod public void finishJsPoll(double ticket){KhatyarRadioService.finishJsPoll((long)ticket);}
  @ReactMethod public void setForegroundState(boolean foreground,Promise promise){try{context.getApplicationContext().getSharedPreferences(KhatyarRadioService.PREFS,Context.MODE_PRIVATE).edit().putBoolean("jsForeground",foreground).putLong("jsForegroundAt",System.currentTimeMillis()).apply();promise.resolve(true);}catch(Throwable e){promise.reject("RADIO_NATIVE",e);}}
  @Override public void invalidate(){try{context.unregisterReceiver(receiver);}catch(Throwable ignored){}super.invalidate();}
}
