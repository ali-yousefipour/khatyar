package ir.mashhad.taxicontrol.radio;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.Context;
import android.content.BroadcastReceiver;
import android.content.IntentFilter;
import android.content.res.Configuration;
import android.graphics.Color;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.media.MediaPlayer;
import android.media.audiofx.Equalizer;
import android.media.audiofx.LoudnessEnhancer;
import android.media.session.MediaSession;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.view.KeyEvent;
import android.widget.RemoteViews;
import ir.mashhad.taxicontrol.R;

import androidx.annotation.Nullable;
import androidx.core.app.NotificationCompat;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.net.URLEncoder;
import java.io.OutputStream;
import java.text.ParsePosition;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.Calendar;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONObject;

public final class KhatyarRadioService extends Service {
  public static final String PREFS = "khatyar_radio_native";
  private static final String CHANNEL = "khatyar_radio_service";
  private static final int NOTIFICATION_ID = 7841;
  private static final int REQUEST_PTT = 7842;
  private static final long POLL_MIN_MS = 30000L;
  private static final long POLL_MAX_MS = 60000L;
  private static final long DOZE_POLL_MS = 120000L;
  private static final long POLL_TRIGGER_DEBOUNCE_MS = 5000L;
  private static final long POLL_BACKOFF_MAX_MS = 300000L;
  private static final long NOTIFICATION_REFRESH_MS = 60000L;
  private static final int DEFAULT_GAIN_MB = 600;
  private static final int MAX_GAIN_MB = 1000;
  private static final String ACTION_NOTIFICATION_PTT = "ir.mashhad.taxicontrol.radio.NOTIFICATION_PTT";
  public static final String ACTION_REFRESH_NOTIFICATION = "ir.mashhad.taxicontrol.radio.REFRESH_NOTIFICATION";
  private final Handler handler = new Handler(Looper.getMainLooper());
  private final ExecutorService io = Executors.newSingleThreadExecutor();
  // Shared across service restarts. Bound JS ownership in case the VM is suspended.
  private static long jsUntil, jsTicket;
  private static boolean receiving;
  static synchronized long claimJsPoll() {
    long now=android.os.SystemClock.elapsedRealtime();
    if(receiving || now<jsUntil)return 0L;
    jsUntil=now+20000L;
    return ++jsTicket;
  }
  static synchronized void finishJsPoll(long ticket) {
    if(jsTicket==ticket)jsUntil=0L;
  }
  private static synchronized boolean claimNativePoll(){
    if(receiving || android.os.SystemClock.elapsedRealtime()<jsUntil)return false;
    receiving=true;
    return true;
  }
  private static synchronized void finishNativePoll(){receiving=false;}
  private volatile long retryAt;
  private volatile int failures;
  private volatile long lastPollAttemptAt;
  private BroadcastReceiver powerStateReceiver;
  private void backoff(){
    failures=Math.min(5,failures+1);
    long exponential=Math.min(configMs("radio.poll_backoff_max_sec",POLL_BACKOFF_MAX_MS),configMs("radio.poll_interval_min_sec",POLL_MIN_MS)*(1L<<(failures-1)));
    retryAt=android.os.SystemClock.elapsedRealtime()+exponential+(long)(Math.random()*5001L);
    android.util.Log.w("KhatyarRadio","native radio poll backoff scheduled ms="+(retryAt-android.os.SystemClock.elapsedRealtime())+" failures="+failures);
  }
  private long offlineRetryDelay(){backoff();return Math.max(POLL_MIN_MS,retryAt-android.os.SystemClock.elapsedRealtime());}
  private long nextPollDelay(){
    if(isPowerRestrictedForPolling())return configMs("radio.poll_doze_interval_sec",DOZE_POLL_MS);
    long min=configMs("radio.poll_interval_min_sec",POLL_MIN_MS),max=configMs("radio.poll_interval_max_sec",POLL_MAX_MS);
    return min+(long)(Math.random()*(max-min+1L));
  }
  private JSONObject runtimeConfig(){try{return new JSONObject(getPrefs().getString("runtimeConfig","{}"));}catch(Throwable ignored){return new JSONObject();}}
  private long configMs(String key,long fallback){try{long n=runtimeConfig().optLong(key.replace("_sec","_sec"),fallback/1000L);if(n<1||n>86400)return fallback;return n*1000L;}catch(Throwable ignored){return fallback;}}
  private boolean configBoolean(String key,boolean fallback){try{return runtimeConfig().optBoolean(key,fallback);}catch(Throwable ignored){return fallback;}}
  private int configInt(String key,int fallback){try{return runtimeConfig().optInt(key,fallback);}catch(Throwable ignored){return fallback;}}
  private long protectedWindowDelayMs(){
    JSONObject config=runtimeConfig();
    if(!configBoolean("radio.feature.enabled",false)||!configBoolean("protected_windows.enabled",true))return 0L;
    String timezone=config.optString("protected_windows.timezone","Asia/Tehran");
    TimeZone zone=TimeZone.getTimeZone(timezone);
    if(!zone.getID().equals(timezone)&&!"GMT".equals(timezone))zone=TimeZone.getTimeZone("Asia/Tehran");
    JSONArray source=config.optJSONArray("protected_windows.attendance_hours");
    int[] hours=source==null?new int[]{7,9,13,14,17,21,23}:new int[source.length()];
    for(int i=0;i<hours.length;i++){int hour=source.optInt(i,-1);if(hour<0||hour>23)return 0L;hours[i]=hour;}
    if(hours.length==0)return 0L;
    java.util.Arrays.sort(hours);
    int margin=Math.max(0,Math.min(60,configInt("protected_windows.margin_minutes",15)));
    Calendar now=Calendar.getInstance(zone);long instant=now.getTimeInMillis();long latestEnd=0L;
    for(int first=0;first<hours.length;){
      int last=first;while(last+1<hours.length&&hours[last+1]==hours[last]+1)last++;
      int startMinute=hours[first]*60-margin,endMinute=hours[last]*60+margin;
      for(int day=-1;day<=1;day++){
        Calendar midnight=(Calendar)now.clone();midnight.set(Calendar.HOUR_OF_DAY,0);midnight.set(Calendar.MINUTE,0);midnight.set(Calendar.SECOND,0);midnight.set(Calendar.MILLISECOND,0);midnight.add(Calendar.DAY_OF_MONTH,day);
        Calendar start=(Calendar)midnight.clone();start.add(Calendar.MINUTE,startMinute);
        Calendar end=(Calendar)midnight.clone();end.add(Calendar.MINUTE,endMinute);
        if(instant>=start.getTimeInMillis()&&instant<end.getTimeInMillis())latestEnd=Math.max(latestEnd,end.getTimeInMillis());
      }
      first=last+1;
    }
    if(latestEnd<=instant)return 0L;
    long min=configMs("protected_windows.resume_jitter_min_sec",30000L),max=configMs("protected_windows.resume_jitter_max_sec",60000L);
    if(max<min)max=min;
    long jitter=min+(long)(Math.random()*(max-min+1L));
    getPrefs().edit().putLong("protectedWindowSkips",getPrefs().getLong("protectedWindowSkips",0L)+1L).apply();
    return latestEnd-instant+jitter;
  }
  private boolean isPowerRestrictedForPolling(){
    try{
      PowerManager pm=(PowerManager)getSystemService(POWER_SERVICE);
      return pm!=null&&(!pm.isInteractive()||(Build.VERSION.SDK_INT>=23&&pm.isDeviceIdleMode()));
    }catch(Throwable ignored){return false;}
  }
  private void requestImmediatePoll(String reason){
    if(destroyed)return;
    long now=android.os.SystemClock.elapsedRealtime();
    long elapsed=now-lastPollAttemptAt;
    long protectedDelay=protectedWindowDelayMs();
    long debounce=configMs("radio.poll_trigger_debounce_sec",POLL_TRIGGER_DEBOUNCE_MS);
    long delay=protectedDelay>0?protectedDelay:(lastPollAttemptAt==0L||elapsed>=debounce?0L:debounce-elapsed);
    handler.removeCallbacks(poller);
    android.util.Log.i("KhatyarRadio","immediate radio poll requested reason="+reason+" debounceMs="+delay);
    handler.postDelayed(poller,delay);
  }
  private void registerPowerStateReceiver(){
    powerStateReceiver=new BroadcastReceiver(){
      @Override public void onReceive(Context context,Intent intent){
        if(intent==null)return;
        String action=intent.getAction();
        if(Intent.ACTION_SCREEN_OFF.equals(action)||isPowerRestrictedForPolling()){
          handler.removeCallbacks(poller);
          handler.postDelayed(poller,DOZE_POLL_MS);
          android.util.Log.i("KhatyarRadio","radio poll deferred by screen-off/Doze power state");
        }else if(Intent.ACTION_USER_PRESENT.equals(action)||Intent.ACTION_SCREEN_ON.equals(action)
            ||PowerManager.ACTION_DEVICE_IDLE_MODE_CHANGED.equals(action)){
          requestImmediatePoll("power_state:"+action);
        }
      }
    };
    IntentFilter filter=new IntentFilter();
    filter.addAction(Intent.ACTION_USER_PRESENT);
    filter.addAction(Intent.ACTION_SCREEN_ON);
    filter.addAction(Intent.ACTION_SCREEN_OFF);
    if(Build.VERSION.SDK_INT>=23)filter.addAction(PowerManager.ACTION_DEVICE_IDLE_MODE_CHANGED);
    try{registerReceiver(powerStateReceiver,filter);}catch(Throwable error){powerStateReceiver=null;android.util.Log.w("KhatyarRadio","power state receiver registration failed",error);}
  }
  private final AtomicBoolean pollInFlight = new AtomicBoolean(false);
  private volatile boolean networkAvailable = true;
  private volatile boolean networkCallbackRegistered = false;
  private android.net.ConnectivityManager connectivityManager;
  private android.net.ConnectivityManager.NetworkCallback networkCallback;
  private MediaSession mediaSession;
  private MediaPlayer player;
  private Equalizer radioEqualizer;
  private long lastId = 0;
  private long serviceStartedAt = 0;
  private boolean destroyed = false;
  // No PTT or playback until a successful, authenticated poll validates attendance.
  private volatile boolean accessDenied = true;
  private android.media.AudioFocusRequest audioFocusRequest;
  private boolean audioFocusHeld = false;
  private boolean radioAuthorized() {
    return !destroyed && !accessDenied && getPrefs().getBoolean("enabled", false);
  }
  private synchronized void revokeRadioAccess() {
    accessDenied = true;
    pendingAudioUrls.clear();
    pendingAudioToken = "";
    getPrefs().edit().putBoolean("notificationPttActive", false).apply();
    releasePlayer();
    Intent off = new Intent(KhatyarRadioModule.ACTION_PTT);
    off.setPackage(getPackageName());off.putExtra("down",false);
    off.putExtra("source","attendance_revoked");sendBroadcast(off);
    try { updateNotification(); } catch(Throwable ignored) {}
  }
  private void acquireAudioFocus() {
    try {
      AudioManager am=(AudioManager)getSystemService(Context.AUDIO_SERVICE);
      if(am==null)return;
      if(Build.VERSION.SDK_INT>=26) {
        audioFocusRequest=new android.media.AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)
          .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA)
            .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build())
          .setOnAudioFocusChangeListener(change -> { if(change==AudioManager.AUDIOFOCUS_LOSS) handler.post(this::releasePlayer); })
          .build();
        audioFocusHeld=am.requestAudioFocus(audioFocusRequest)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
      } else {
        audioFocusHeld=am.requestAudioFocus(change -> { if(change==AudioManager.AUDIOFOCUS_LOSS) handler.post(this::releasePlayer); },
          AudioManager.STREAM_MUSIC,AudioManager.AUDIOFOCUS_GAIN_TRANSIENT)==AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
      }
    }catch(Throwable ignored){}
  }
  private void releaseAudioFocus() {
    if(!audioFocusHeld)return;
    try {AudioManager am=(AudioManager)getSystemService(Context.AUDIO_SERVICE);
      if(am!=null && Build.VERSION.SDK_INT>=26 && audioFocusRequest!=null)am.abandonAudioFocusRequest(audioFocusRequest);
    }catch(Throwable ignored){}
    audioFocusHeld=false;
    audioFocusRequest=null;
  }


  private boolean playbackActive() { return getPrefs().getBoolean("playbackActive", false); }
  private final java.util.ArrayDeque<String> pendingAudioUrls = new java.util.ArrayDeque<>();
  private String pendingAudioToken = "";
  private void setPlaybackActive(boolean active) {
    try {
      android.content.SharedPreferences.Editor editor = getPrefs().edit().putBoolean("playbackActive", active);
      if (!active) editor.remove("audioSessionId");
      editor.apply();
    } catch (Throwable ignored) {}
  }
  public static int clampGainMb(int gainMb) { return Math.max(0, Math.min(MAX_GAIN_MB, gainMb)); }
  private int amplificationGainMb() { return clampGainMb(getPrefs().getInt("amplificationGainMb", DEFAULT_GAIN_MB)); }

  private static final long FOREGROUND_HEARTBEAT_TIMEOUT_MS = 6000L;
  private boolean isAppInForeground() {
    try {
      android.content.SharedPreferences p = getPrefs();
      boolean jsForeground = p.getBoolean("jsForeground", false);
      long jsAt = p.getLong("jsForegroundAt", 0L);
      if (jsForeground && (System.currentTimeMillis() - jsAt) <= FOREGROUND_HEARTBEAT_TIMEOUT_MS) return true;
    } catch (Throwable ignored) {}
    return false;
  }

  private final Runnable poller = new Runnable() {
    @Override public void run() {
      if (destroyed) return;
      long protectedDelay=protectedWindowDelayMs();
      if(protectedDelay>0L){android.util.Log.i("KhatyarRadio","radio poll deferred: protected attendance window");handler.postDelayed(this,protectedDelay);return;}
      if (!networkAvailable && !networkCallbackRegistered) {
        try { networkAvailable = connectivityManager != null && connectivityManager.getActiveNetwork() != null; }
        catch (Throwable ignored) {}
      }
      if (isPowerRestrictedForPolling()) {
        android.util.Log.i("KhatyarRadio","native radio poll deferred: screen off or Doze");
        handler.postDelayed(this, DOZE_POLL_MS);
        return;
      }
      if (!networkAvailable) {
        if (!networkCallbackRegistered) handler.postDelayed(this, offlineRetryDelay());
        return;
      }
      if (!isAppInForeground() && android.os.SystemClock.elapsedRealtime()>=retryAt && pollInFlight.compareAndSet(false, true)) {
        io.execute(() -> {
          try {
            if(!claimNativePoll())return;
            lastPollAttemptAt=android.os.SystemClock.elapsedRealtime();
            try { pollOnce(); } finally { finishNativePoll(); }
          }
          finally { pollInFlight.set(false); }
        });
      }
      handler.postDelayed(this, nextPollDelay());
    }
  };

  private final Runnable notificationRefresher = new Runnable() {
    @Override public void run() {
      if (destroyed) return;
      try { updateNotification(); } catch (Throwable ignored) {}
      handler.postDelayed(this, NOTIFICATION_REFRESH_MS);
    }
  };

  @Override public void onCreate() {
    super.onCreate();
    serviceStartedAt = System.currentTimeMillis();
    // Android requires a foreground service to publish its notification immediately
    // after startForegroundService(). Do not initialize MediaSession or other
    // components before this call; a failure there can trigger the platform's
    // ForegroundServiceDidNotStartInTimeException.
    createNotificationChannel();
    startForegroundCompat();
    registerNetworkCallback();
    registerPowerStateReceiver();
    android.util.Log.i("KhatyarRadio", "foreground radio service created");
    setupMediaSession();
    // Build the richer PTT notification only after Android has acknowledged
    // the foreground service; RemoteViews can be slow on some devices.
    handler.post(() -> { try { updateNotification(); } catch (Throwable ignored) {} });
    lastId = getPrefs().getLong("lastId", 0L);
    getPrefs().edit().putLong("sessionStartedAt", serviceStartedAt).putBoolean("playbackActive", false).putBoolean("notificationPttActive", false).remove("audioSessionId").apply();
    handler.post(poller);
    handler.postDelayed(notificationRefresher, NOTIFICATION_REFRESH_MS);
  }

  @Override public int onStartCommand(Intent intent, int flags, int startId) {
    if (intent != null && ACTION_NOTIFICATION_PTT.equals(intent.getAction())) {
      toggleNotificationPtt();
      return START_STICKY;
    }
    if (intent != null && ACTION_REFRESH_NOTIFICATION.equals(intent.getAction())) {
      updateNotification();
      return START_STICKY;
    }
    if (!getPrefs().getBoolean("enabled", false)) { stopSelf(); return START_NOT_STICKY; }
    return START_STICKY;
  }

  private android.content.SharedPreferences getPrefs() { return getSharedPreferences(PREFS, MODE_PRIVATE); }

  private void registerNetworkCallback() {
    try {
      connectivityManager = (android.net.ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
      if (connectivityManager == null) { networkAvailable = false; return; }
      networkCallback = new android.net.ConnectivityManager.NetworkCallback() {
        @Override public void onAvailable(android.net.Network network) {
          networkAvailable = true;
          failures = 0;
          retryAt = 0L;
          android.util.Log.i("KhatyarRadio", "default network available; resuming native radio poll");
          requestImmediatePoll("network_available");
        }
        @Override public void onLost(android.net.Network network) {
          if (connectivityManager != null && connectivityManager.getActiveNetwork() != null) return;
          networkAvailable = false;
          handler.removeCallbacks(poller);
          android.util.Log.w("KhatyarRadio", "default network lost; pausing native radio poll");
        }
      };
      connectivityManager.registerDefaultNetworkCallback(networkCallback);
      networkCallbackRegistered = true;
      networkAvailable = connectivityManager.getActiveNetwork() != null;
      android.util.Log.i("KhatyarRadio", networkAvailable ? "network callback registered: online" : "network callback registered: offline");
    } catch (Throwable error) {
      networkCallbackRegistered = false;
      try { networkAvailable = connectivityManager != null && connectivityManager.getActiveNetwork() != null; }
      catch (Throwable ignored) { networkAvailable = false; }
      android.util.Log.w("KhatyarRadio", "network callback registration failed; using bounded fallback polling", error);
    }
  }

  private void createNotificationChannel() {
    if (Build.VERSION.SDK_INT >= 26) {
      NotificationChannel c = new NotificationChannel(CHANNEL, "بی‌سیم خطیار", NotificationManager.IMPORTANCE_LOW);
      c.setDescription("دریافت پیام و آماده‌به‌کاری بی‌سیم خطیار در پس‌زمینه");
      c.setSound(null, null);
      ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).createNotificationChannel(c);
    }
  }

  private PendingIntent buildPttPendingIntent() {
    Intent i = new Intent(this, KhatyarRadioService.class);
    i.setAction(ACTION_NOTIFICATION_PTT);
    int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
    return PendingIntent.getService(this, REQUEST_PTT, i, flags);
  }

  private String toPersianDigits(String value) {
    if (value == null) return "";
    return value.replace('0','۰').replace('1','۱').replace('2','۲').replace('3','۳').replace('4','۴').replace('5','۵').replace('6','۶').replace('7','۷').replace('8','۸').replace('9','۹');
  }

  private String jalaliToday() {
    java.util.Calendar cal = java.util.Calendar.getInstance(java.util.TimeZone.getTimeZone("Asia/Tehran"));
    // تاریخ شمسی مستقیماً هنگام هر refresh محاسبه می‌شود؛ به کش یا مقدار قدیمی وابسته نیست.
    int gy = cal.get(java.util.Calendar.YEAR);
    int gm = cal.get(java.util.Calendar.MONTH) + 1;
    int gd = cal.get(java.util.Calendar.DAY_OF_MONTH);
    int[] j = gregorianToJalali(gy, gm, gd);
    return toPersianDigits(String.format(Locale.US, "%04d/%02d/%02d", j[0], j[1], j[2]));
  }

  private int[] gregorianToJalali(int gy, int gm, int gd) {
    int[] gdm = {0,31,28,31,30,31,30,31,31,30,31,30,31};
    int gy2 = gy - 1600;
    int gm2 = gm - 1;
    int gd2 = gd - 1;
    int gDayNo = 365 * gy2 + (gy2 + 3) / 4 - (gy2 + 99) / 100 + (gy2 + 399) / 400;
    for (int i = 0; i < gm2; ++i) gDayNo += gdm[i + 1];
    if (gm2 > 1 && ((gy % 4 == 0 && gy % 100 != 0) || (gy % 400 == 0))) gDayNo++;
    gDayNo += gd2;
    int jDayNo = gDayNo - 79;
    int jNp = jDayNo / 12053;
    jDayNo %= 12053;
    int jy = 979 + 33 * jNp + 4 * (jDayNo / 1461);
    jDayNo %= 1461;
    if (jDayNo >= 366) {
      jy += (jDayNo - 1) / 365;
      jDayNo = (jDayNo - 1) % 365;
    }
    int jm = jDayNo < 186 ? 1 + jDayNo / 31 : 7 + (jDayNo - 186) / 30;
    int jd = 1 + (jDayNo < 186 ? jDayNo % 31 : (jDayNo - 186) % 30);
    return new int[]{jy, jm, jd};
  }

  private String elapsedShift(String startedAt) {
    if (startedAt == null || startedAt.trim().isEmpty()) return "شیفت فعال ثبت نشده";
    try {
      SimpleDateFormat parser = new SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US);
      parser.setLenient(false);
      parser.setTimeZone(java.util.TimeZone.getTimeZone("Asia/Tehran"));
      Date start = parser.parse(startedAt.trim());
      if (start == null) return "زمان شروع شیفت نامشخص";
      long elapsedMinutes = (System.currentTimeMillis() - start.getTime()) / 60000L;
      if (elapsedMinutes < 0 || elapsedMinutes > 24L * 60L) return "شیفت فعال ثبت نشده";
      return "مدت شیفت: " + toPersianDigits(String.format(Locale.US, "%d:%02d", elapsedMinutes / 60, elapsedMinutes % 60));
    } catch (Exception ignored) { return "زمان شروع شیفت نامشخص"; }
  }

  private Notification buildRadioNotification() {
    boolean pttActive = getPrefs().getBoolean("notificationPttActive", false);

    RemoteViews compact = new RemoteViews(getPackageName(), R.layout.khatyar_radio_notification);
    RemoteViews expanded = new RemoteViews(getPackageName(), R.layout.khatyar_radio_notification_big);
    PendingIntent ptt = buildPttPendingIntent();

    String status = accessDenied ? "در انتظار تأیید حضور" : (pttActive ? "در حال صحبت" : "بی‌سیم متصل");
    String channelName = getPrefs().getString("channelName", "").trim();
    String role = getPrefs().getString("userRole", "").trim();
    String fullName = getPrefs().getString("userName", "").trim();
    String shift = elapsedShift(getPrefs().getString("shiftStartedAt", ""));
    String channel = channelName.isEmpty() ? "کانال انتخاب نشده" : "کانال: " + channelName;
    String info = channel + "  •  " + status;
    String compactInfo = (fullName.isEmpty() ? "خطیار" : fullName) + " • " + (channelName.isEmpty() ? "بی‌سیم" : channelName);
    String pttLabel = pttActive ? "پایان" : "PTT";

    compact.setTextViewText(R.id.khatyar_notification_status, status + " • " + shift);
    compact.setTextViewText(R.id.khatyar_notification_info, compactInfo);
    compact.setTextViewText(R.id.khatyar_notification_ptt_label, pttLabel);
    compact.setOnClickPendingIntent(R.id.khatyar_notification_ptt, ptt);

    expanded.setTextViewText(R.id.khatyar_notification_status, status);
    expanded.setTextViewText(R.id.khatyar_notification_info, info);
    expanded.setTextViewText(R.id.khatyar_notification_date, "تاریخ امروز: " + jalaliToday());
    expanded.setTextViewText(R.id.khatyar_notification_identity, (fullName.isEmpty() ? "کاربر خطیار" : fullName) + (role.isEmpty() ? "" : "  •  " + role));
    expanded.setTextViewText(R.id.khatyar_notification_shift, shift);
    expanded.setTextViewText(R.id.khatyar_notification_ptt_label, pttLabel);
    expanded.setOnClickPendingIntent(R.id.khatyar_notification_ptt, ptt);

    // RemoteViews are rendered by SystemUI, whose notification background can
    // differ from the app theme. Never resolve ?android:textColor* in the app.
    boolean night = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
      == Configuration.UI_MODE_NIGHT_YES;
    int primaryText = Color.parseColor(night ? "#FFFFFFFF" : "#FF17212E");
    int secondaryText = Color.parseColor(night ? "#FFD8E0E7" : "#FF475569");
    compact.setTextColor(R.id.khatyar_notification_status, primaryText);
    compact.setTextColor(R.id.khatyar_notification_info, secondaryText);
    expanded.setTextColor(R.id.khatyar_notification_status, primaryText);
    expanded.setTextColor(R.id.khatyar_notification_info, secondaryText);
    expanded.setTextColor(R.id.khatyar_notification_date, secondaryText);
    expanded.setTextColor(R.id.khatyar_notification_identity, primaryText);
    expanded.setTextColor(R.id.khatyar_notification_shift, secondaryText);
    expanded.setTextColor(R.id.khatyar_notification_brand, secondaryText);
    expanded.setTextColor(R.id.khatyar_notification_hint, secondaryText);

    Intent launch = getPackageManager().getLaunchIntentForPackage(getPackageName());
    PendingIntent contentIntent = null;
    if (launch != null) {
      int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 23 ? PendingIntent.FLAG_IMMUTABLE : 0);
      contentIntent = PendingIntent.getActivity(this, 7841, launch, flags);
    }

    NotificationCompat.Builder b = new NotificationCompat.Builder(this, CHANNEL)
      .setSmallIcon(getApplicationInfo().icon)
      .setContentTitle("خطیار • " + status)
      .setContentText(compactInfo + " • " + shift)
      .setSubText(jalaliToday())
      .setCustomContentView(compact)
      .setCustomBigContentView(expanded)
      .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
      // Full name and shift details are sensitive on an unattended lock screen.
      .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
      .setOngoing(true)
      .setOnlyAlertOnce(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .setPriority(NotificationCompat.PRIORITY_LOW);

    if (contentIntent != null) b.setContentIntent(contentIntent);
    return b.build();
  }

  private void startForegroundCompat() {
    // The first notification must be cheap and independent of preferences,
    // RemoteViews, and MediaSession to meet Android's foreground deadline.
    Notification n = new NotificationCompat.Builder(this, CHANNEL)
        .setSmallIcon(getApplicationInfo().icon)
        .setContentTitle("خطیار • بی‌سیم")
        .setContentText("بی‌سیم خطیار فعال است")
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setCategory(NotificationCompat.CATEGORY_SERVICE)
        .setPriority(NotificationCompat.PRIORITY_LOW)
        .build();
    if (Build.VERSION.SDK_INT >= 29) {
      startForeground(NOTIFICATION_ID, n, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
    } else {
      startForeground(NOTIFICATION_ID, n);
    }
  }

  private void updateNotification() {
    ((NotificationManager)getSystemService(NOTIFICATION_SERVICE)).notify(NOTIFICATION_ID, buildRadioNotification());
  }

  @Override public void onConfigurationChanged(Configuration newConfig) {
    super.onConfigurationChanged(newConfig);
    try { updateNotification(); } catch (Throwable ignored) {}
  }

  private void toggleNotificationPtt() {
    if (!radioAuthorized() || getPrefs().getLong("channelId", 0L) <= 0 || playbackActive() || player != null) return;
    boolean active = getPrefs().getBoolean("notificationPttActive", false);
    if (active) {
      sendPtt(false, "notification");
      getPrefs().edit().putBoolean("notificationPttActive", false).apply();
    } else {
      sendPtt(true, "notification");
      getPrefs().edit().putBoolean("notificationPttActive", true).apply();
    }
    updateNotification();
  }

  private void setupMediaSession() {
    mediaSession = new MediaSession(this, "KhatyarRadioPTT");
    if (Build.VERSION.SDK_INT >= 21) mediaSession.setFlags(MediaSession.FLAG_HANDLES_MEDIA_BUTTONS | MediaSession.FLAG_HANDLES_TRANSPORT_CONTROLS);
    mediaSession.setCallback(new MediaSession.Callback() {
      @Override public boolean onMediaButtonEvent(Intent intent) {
        KeyEvent e = intent == null ? null : intent.getParcelableExtra(Intent.EXTRA_KEY_EVENT);
        if (e == null) return false;
        int code = e.getKeyCode();
        boolean headset = code == KeyEvent.KEYCODE_HEADSETHOOK || code == KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE || code == KeyEvent.KEYCODE_MEDIA_PLAY || code == KeyEvent.KEYCODE_MEDIA_PAUSE;
        if (!headset) return super.onMediaButtonEvent(intent);
        if (e.getAction() == KeyEvent.ACTION_DOWN && e.getRepeatCount() == 0) sendPtt(true, "headset");
        else if (e.getAction() == KeyEvent.ACTION_UP) sendPtt(false, "headset");
        return true;
      }
    });
    mediaSession.setActive(true);
  }

  private void sendPtt(boolean down, String source) {
    if (!radioAuthorized() || getPrefs().getLong("channelId", 0L) <= 0 || playbackActive() || player != null) return;
    Intent i = new Intent(KhatyarRadioModule.ACTION_PTT); i.setPackage(getPackageName());
    i.putExtra("down", down); i.putExtra("source", source); sendBroadcast(i);
  }

  private void pollOnce() {
    try {
      // The React Native foreground poller owns live updates while the app is visible.
      // Keep the native loop for background reception only; otherwise both
      // clients hit the same radio endpoint on every tick.
      if (isAppInForeground()) return;
      android.content.SharedPreferences p = getPrefs();
      String token = p.getString("token", ""), base = p.getString("baseUrl", "");
      long channel = p.getLong("channelId", 0L), userId = p.getLong("userId", 0L);
      boolean listenAll = p.getBoolean("listenAll", false);
      long sessionVersion=p.getLong("sessionVersion",0L);
      boolean initializing=!p.getBoolean("initialized",false);
      if (token == null || token.isEmpty() || base == null || base.isEmpty() || !p.getBoolean("enabled", false)) return;
      String endpoint;
      if (listenAll) endpoint = base.replaceAll("/+$", "") + "/radio-api-v2.php?op=poll-all&after=" + lastId;
      else {
        if (channel <= 0) return;
        endpoint = base.replaceAll("/+$", "") + "/radio-api-v2.php?op=poll&channel_id=" + channel + "&after=" + lastId;
      }
      if(initializing)endpoint+="&initialize=1";
       else endpoint+="&wait_ms=3500";
      android.net.ConnectivityManager cm=(android.net.ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
      if(cm!=null && cm.getActiveNetwork()==null){networkAvailable=false;android.util.Log.w("KhatyarRadio","poll skipped: no active network");return;}
      String body = get(endpoint, token);
      synchronized(KhatyarRadioService.class){
      if(destroyed||p.getLong("sessionVersion",0L)!=sessionVersion||p.getLong("channelId",0L)!=channel||p.getLong("userId",0L)!=userId||p.getBoolean("listenAll",false)!=listenAll||!p.getBoolean("enabled",false)||!token.equals(p.getString("token","")))return;
      if ("__RADIO_REFRESH__".equals(body) || "__RADIO_PAUSE__".equals(body)) {
        synchronized(this){accessDenied=true;pendingAudioUrls.clear();pendingAudioToken="";releasePlayer();}
        if("__RADIO_REFRESH__".equals(body)){
          Intent refresh=new Intent(KhatyarRadioModule.ACTION_PTT);
          refresh.setPackage(getPackageName());refresh.putExtra("source","radio_refresh");sendBroadcast(refresh);
        }
        backoff();
        return;
      }
      if ("__RADIO_FORBIDDEN__".equals(body)) {
        synchronized(this) { revokeRadioAccess(); }
        p.edit().putBoolean("enabled",false).putLong("sessionVersion",sessionVersion+1L).apply();
        handler.post(this::stopSelf);
        return;
      }
      if (body == null || body.isEmpty()) { backoff(); return; }
      JSONObject root = new JSONObject(body);
      if(!root.optBoolean("ok",false) || (initializing ? !root.has("last_message_id") : root.optJSONArray("messages")==null)){
        backoff(); return;
      }
      if(failures>0)android.util.Log.i("KhatyarRadio","native radio poll recovered after transient failures="+failures);
      failures=0;retryAt=0L;
      accessDenied = false;
      JSONArray messages = root.optJSONArray("messages");
      boolean initialized = p.getBoolean("initialized", false);
      if (!initialized) {
        if(!root.has("last_message_id"))return;
        lastId=Math.max(0L,root.optLong("last_message_id",0L));
        p.edit().putLong("lastId",lastId).putBoolean("initialized",true).apply();
        return;
      }
      for (int idx = 0; messages != null && idx < messages.length(); idx++) {
        JSONObject m = messages.optJSONObject(idx); if (m == null) continue;
        if(!listenAll&&m.optLong("channel_id",channel)!=channel)continue;
        long id = m.optLong("id", 0L); if(id<=lastId)continue;lastId = id;
        if (m.optLong("sender_id", 0L) == userId) continue;
        String audio = m.optString("audio_url", "");
        if (!audio.isEmpty() && !isAppInForeground()) {
          android.util.Log.i("KhatyarRadio","radio audio received; enqueueing playback messageId="+id);
          enqueueRemote(audio, token);
        }
      }
      p.edit().putLong("lastId", lastId).apply();
      }
    } catch (Throwable error) { backoff();android.util.Log.w("KhatyarRadio","native radio poll failed; retry scheduled",error); }
  }

  private long messageTimeMillis(JSONObject m) {
    String[] keys = {"created_at", "sent_at", "timestamp", "createdAt", "sentAt"};
    for (String key : keys) {
      try {
        Object raw = m.opt(key);
        if (raw == null) continue;
        if (raw instanceof Number) {
          long v = ((Number) raw).longValue();
          return v < 100000000000L ? v * 1000L : v;
        }
        String s = String.valueOf(raw).trim();
        if (s.isEmpty()) continue;
        try { long v = Long.parseLong(s); return v < 100000000000L ? v * 1000L : v; } catch (Throwable ignored) {}
        String[] formats = {"yyyy-MM-dd'T'HH:mm:ss.SSSXXX","yyyy-MM-dd'T'HH:mm:ssXXX","yyyy-MM-dd HH:mm:ss","yyyy-MM-dd'T'HH:mm:ss"};
        for (String f : formats) {
          try {
            SimpleDateFormat df = new SimpleDateFormat(f, Locale.US);
            Date d = df.parse(s, new ParsePosition(0));
            if (d != null) return d.getTime();
          } catch (Throwable ignored) {}
        }
      } catch (Throwable ignored) {}
    }
    return 0L;
  }

  private String refreshAccessToken() {
    HttpURLConnection c = null;
    final android.content.SharedPreferences prefs=getPrefs();
    final long expectedSession=prefs.getLong("sessionVersion",0L);
    final long expectedUser=prefs.getLong("userId",0L);
    final String expectedRefresh=prefs.getString("refreshToken","");
    try {
      String base=prefs.getString("baseUrl","");
      if(base.isEmpty()||expectedRefresh.isEmpty()||expectedUser<=0L||!prefs.getBoolean("enabled",false))return null;
      c=(HttpURLConnection)new URL(base.replaceAll("/+$","")+"/session/renew").openConnection();
      c.setRequestMethod("POST");c.setConnectTimeout(7000);c.setReadTimeout(12000);c.setDoOutput(true);c.setUseCaches(false);
      c.setRequestProperty("Accept","application/json");
      c.setRequestProperty("Content-Type","application/x-www-form-urlencoded; charset=UTF-8");
      byte[] form=("refresh="+URLEncoder.encode(expectedRefresh,"UTF-8")).getBytes("UTF-8");
      c.setFixedLengthStreamingMode(form.length);
      try(OutputStream out=c.getOutputStream()){out.write(form);}
      int renewCode=c.getResponseCode();
      if(renewCode!=200){android.util.Log.w("KhatyarRadio","background token renewal returned HTTP "+renewCode);return null;}
      StringBuilder body=new StringBuilder();
      try(BufferedReader reader=new BufferedReader(new InputStreamReader(c.getInputStream(),"UTF-8"))){String line;while((line=reader.readLine())!=null)body.append(line);}
      JSONObject result=new JSONObject(body.toString());
      String access=result.optString("access",""),nextRefresh=result.optString("refresh","");
      if(access.isEmpty()||nextRefresh.isEmpty())return null;
      synchronized(KhatyarRadioService.class){
        // A channel/account switch or another successful refresh may have
        // replaced this session while the network request was in flight.
        if(!prefs.getBoolean("enabled",false)
            ||prefs.getLong("sessionVersion",0L)!=expectedSession
            ||prefs.getLong("userId",0L)!=expectedUser
            ||!expectedRefresh.equals(prefs.getString("refreshToken","")))return null;
        prefs.edit().putString("token",access).putString("refreshToken",nextRefresh).apply();
      }
      android.util.Log.i("KhatyarRadio","background token renewal succeeded; session guard accepted");
      Intent update=new Intent(KhatyarRadioModule.ACTION_TOKEN_REFRESHED);
      update.setPackage(getPackageName());update.putExtra("access",access);update.putExtra("refresh",nextRefresh);sendBroadcast(update);
      return access;
    }catch(Throwable error){android.util.Log.w("KhatyarRadio","Background token renewal failed",error);return null;}
    finally{if(c!=null)c.disconnect();}
  }
  private String get(String endpoint,String token){return get(endpoint,token,true);}
  private String get(String endpoint, String token, boolean allowRefresh) {
    HttpURLConnection c = null;
    try {
      c = (HttpURLConnection)new URL(endpoint).openConnection(); c.setConnectTimeout(7000); c.setReadTimeout(12000); c.setUseCaches(false);
      c.setRequestProperty("Accept", "application/json"); if (token != null && !token.isEmpty()) c.setRequestProperty("Authorization", "Bearer " + token);
      int code = c.getResponseCode();
      if(code==401){
        if(allowRefresh){String renewed=refreshAccessToken();if(renewed!=null){c.disconnect();c=null;return get(endpoint,renewed,false);}}
        return "__RADIO_REFRESH__";
      }
      if (code == 403) {
        try(BufferedReader error=new BufferedReader(new InputStreamReader(c.getErrorStream(),"UTF-8"))){
          char[] buf=new char[4096];int size=0,n;
          while(size<buf.length && (n=error.read(buf,size,buf.length-size))>0)size+=n;
          JSONObject denied=new JSONObject(new String(buf,0,size));
          if("radio_access_denied".equals(denied.optString("error_code")) ||
              (!denied.optBoolean("ok",true) && denied.optString("error").matches(".*(شیفت کاری|عضو این کانال نیستید|دسترسی این دستگاه|فقط برای سمت).*")))
            return "__RADIO_FORBIDDEN__";
        }catch(Exception ignored){}
        return "__RADIO_PAUSE__";
      }
      if (code < 200 || code >= 300) return null;
      BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8")); StringBuilder out = new StringBuilder(); String line;
      while ((line = r.readLine()) != null) out.append(line); r.close(); return out.toString();
    } catch (Throwable e) { android.util.Log.w("KhatyarRadio","radio HTTP request failed: "+e.getClass().getSimpleName(),e);return null; } finally { if (c != null) c.disconnect(); }
  }

  private synchronized void enqueueRemote(String audioUrl, String token) {
    if (!radioAuthorized() || audioUrl == null || audioUrl.isEmpty()) return;
    if (pendingAudioUrls.size() >= 20) pendingAudioUrls.pollFirst();
    pendingAudioUrls.offerLast(audioUrl);
    pendingAudioToken = token == null ? "" : token;
    if (player == null && !playbackActive()) playNextRemote();
  }
  private synchronized void playNextRemote() {
    if (!radioAuthorized() || player != null || pendingAudioUrls.isEmpty()) return;
    String url = pendingAudioUrls.pollFirst();
    playRemote(url, pendingAudioToken);
  }
  private void ensureMaxMediaVolume() {
    try {
      AudioManager am = (AudioManager)getSystemService(Context.AUDIO_SERVICE);
      if (am == null) return;
      int max = am.getStreamMaxVolume(AudioManager.STREAM_MUSIC);
      if (max > 0 && am.getStreamVolume(AudioManager.STREAM_MUSIC) < max) am.setStreamVolume(AudioManager.STREAM_MUSIC, max, 0);
    } catch (Throwable ignored) {}
  }

  private synchronized void releasePlayer() {
    if (radioAmplifier != null) {
      try { radioAmplifier.release(); } catch (RuntimeException ignored) {}
      radioAmplifier = null;
    }
    Equalizer eq = radioEqualizer;
    radioEqualizer = null;
    if (eq != null) { try { eq.setEnabled(false); } catch (Throwable ignored) {} try { eq.release(); } catch (Throwable ignored) {} }
    MediaPlayer old = player;
    player = null;
    if (old != null) { try { old.stop(); } catch (Throwable ignored) {} try { old.release(); } catch (Throwable ignored) {} }
    setPlaybackActive(false);
    releaseAudioFocus();
  }

  /**
   * Gives received speech a narrow-band walkie-talkie character without requiring
   * a third-party DSP library. The recorder is already 8 kHz mono, so we keep the
   * processing focused on speech and avoid artificial reverb/bass.
   */
  private void attachRadioEqualizer(MediaPlayer mp) {
    try {
      if (Build.VERSION.SDK_INT < 19) return;
      Equalizer eq = new Equalizer(0, mp.getAudioSessionId());
      short bands = eq.getNumberOfBands();
      if (bands <= 0) { eq.release(); return; }

      for (short b = 0; b < bands; b++) {
        int centerHz = eq.getCenterFreq(b) / 1000;
        short level;
        if (centerHz < 300) {
          level = -1200;
        } else if (centerHz < 700) {
          level = -450;
        } else if (centerHz < 1800) {
          level = 650;
        } else if (centerHz < 3000) {
          level = 350;
        } else {
          level = -900;
        }
        try { eq.setBandLevel(b, level); } catch (Throwable ignored) {}
      }
      eq.setEnabled(true);
      radioEqualizer = eq;
    } catch (Throwable ignored) {
      radioEqualizer = null;
    }
  }

  private LoudnessEnhancer radioAmplifier;

  private void attachAmplifier(MediaPlayer mp) {
    try {
      radioAmplifier = new LoudnessEnhancer(mp.getAudioSessionId());
      radioAmplifier.setTargetGain(amplificationGainMb());
      radioAmplifier.setEnabled(true);
    } catch (RuntimeException error) {
      android.util.Log.w("KhatyarRadio", "Speech amplification unavailable", error);
    }
  }

  /** Native radio SFX for background reception. Generated locally so no extra audio asset/dependency is required. */
  private void playRadioSfx(boolean opening, boolean closing) {
    if(!destroyed)RadioSfxPlayer.play(this,opening?"receive_leadin":"receive_tail");
  }

  private void playRadioKeyTone(boolean pressed) {
    if(!destroyed)RadioSfxPlayer.play(this,pressed?"ptt_press":"roger");
  }

  public synchronized void setAmplificationGain(int gainMb) {
    int safe = clampGainMb(gainMb);
    getPrefs().edit().putInt("amplificationGainMb", safe).apply();
    if (radioAmplifier != null) {
      try { radioAmplifier.setTargetGain(safe); } catch (RuntimeException ignored) {}
    }
  }

  private synchronized void playRemote(String audioUrl, String token) {
    try {
      if (!radioAuthorized()) return;
      if (audioUrl.startsWith("/")) {
        String base = getPrefs().getString("baseUrl", "").replaceAll("/+$", "");
        if (audioUrl.startsWith("/api/") && base.endsWith("/api")) base = base.substring(0, base.length() - 4);
        audioUrl = base + audioUrl;
      }
      releasePlayer();
      acquireAudioFocus();
      player = new MediaPlayer();
      player.setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
      try { player.setWakeMode(this, PowerManager.PARTIAL_WAKE_LOCK); } catch (Throwable ignored) {}
      Map<String,String> headers = new HashMap<>(); if (token != null && !token.isEmpty()) headers.put("Authorization", "Bearer " + token);
      player.setDataSource(this, android.net.Uri.parse(audioUrl), headers);
      final long playbackSession=getPrefs().getLong("sessionVersion",0L);
      player.setOnCompletionListener(mp -> { synchronized (KhatyarRadioService.this) { if(!radioAuthorized()||player!=mp||getPrefs().getLong("sessionVersion",0L)!=playbackSession)return;playRadioSfx(false,true); releasePlayer(); playNextRemote(); } });
      player.setOnErrorListener((mp, what, extra) -> { synchronized (KhatyarRadioService.this) { if(destroyed||player!=mp||getPrefs().getLong("sessionVersion",0L)!=playbackSession)return true; android.util.Log.w("KhatyarRadio","radio audio playback failed what="+what+" extra="+extra); releasePlayer(); playNextRemote(); } return true; });
      player.setOnPreparedListener(mp -> {
        if(destroyed||player!=mp||getPrefs().getLong("sessionVersion",0L)!=playbackSession)return;
        try {
          ensureMaxMediaVolume();
          int sessionId = mp.getAudioSessionId();
          getPrefs().edit().putInt("audioSessionId", Math.max(0, sessionId)).putBoolean("playbackActive", true).apply();
          attachRadioEqualizer(mp);
          attachAmplifier(mp);
          final long preparedSession=getPrefs().getLong("sessionVersion",0L);
          RadioSfxPlayer.play(this,"receive_leadin",played->handler.post(()->{
            synchronized(KhatyarRadioService.this){
              if(!radioAuthorized()||player!=mp||getPrefs().getLong("sessionVersion",0L)!=preparedSession)return;
              try{ensureMaxMediaVolume();mp.start();android.util.Log.i("KhatyarRadio","radio audio playback started");}catch(RuntimeException error){android.util.Log.w("KhatyarRadio","radio audio playback start failed",error);releasePlayer();playNextRemote();}
            }
          }));
        } catch (Throwable ignored) {
          setPlaybackActive(false);
        }
      });
      player.prepareAsync();
    } catch (Throwable error) { android.util.Log.w("KhatyarRadio","radio audio player setup failed",error);releasePlayer(); }
  }

  @Override public void onDestroy() {
    destroyed = true; accessDenied = true; handler.removeCallbacksAndMessages(null); io.shutdownNow();
    if(connectivityManager!=null&&networkCallback!=null){try{connectivityManager.unregisterNetworkCallback(networkCallback);}catch(Throwable error){android.util.Log.w("KhatyarRadio","network callback unregister failed",error);}}
    if(powerStateReceiver!=null){try{unregisterReceiver(powerStateReceiver);}catch(Throwable error){android.util.Log.w("KhatyarRadio","power state receiver unregister failed",error);}}
    powerStateReceiver=null;
    networkCallback=null;networkCallbackRegistered=false;networkAvailable=false;
    android.util.Log.i("KhatyarRadio","foreground radio service destroyed");
    if (mediaSession != null) { try { mediaSession.setActive(false); mediaSession.release(); } catch (Throwable ignored) {} mediaSession = null; }
    synchronized(this){pendingAudioUrls.clear();releasePlayer();}
    super.onDestroy();
  }
  @Nullable @Override public IBinder onBind(Intent intent) { return null; }
}
