package ir.mashhad.taxicontrol.radio;
import java.util.*;
public final class SmartPresenceEngineTest {
 static void check(boolean b,String why){if(!b)throw new AssertionError(why);}
 public static void main(String[] args){
  SmartPresenceEngine.Slot restored=new SmartPresenceEngine.Slot(100,3);
  SmartPresenceEngine.restore(restored,false,false,279);
  check(SmartPresenceEngine.active(Arrays.asList(restored),279)==restored,"unanswered import within deadline remains active");
  SmartPresenceEngine.restore(restored,true,false,280);
  check(restored.done&&restored.issued,"expired imports consume quota without alert");
  SmartPresenceEngine.restore(restored,false,true,101);
  check(restored.done&&restored.issued,"queued proof is not prompted twice");
  SmartPresenceEngine.Signals a=new SmartPresenceEngine.Signals();
  a.tick(1000);a.gps(false,1000);a.tick(600999);
  check(a.ready(600999,1800000)==0,"GPS off less than ten minutes");a.tick(601000);
  check(a.ready(601000,1800000)==SmartPresenceEngine.GPS_OFF,"GPS off ten minutes");
  a.latched|=SmartPresenceEngine.GPS_OFF;check(a.ready(601000,1800000)==0,"same incident only once");
  a.gps(true,602000);a.gps(false,603000);a.tick(1203000);
  check(a.ready(1203000,1800000)==SmartPresenceEngine.GPS_OFF,"new GPS incident");
  a.gps(true,1204000);a.activity(1204000);
  for(long t=1205000;t<=1805000;t+=60000){a.tick(t);a.fix(1,t);}
  check(a.ready(1805000,1800000)==SmartPresenceEngine.OUTSIDE,"continuous reliable outside fixes ten minutes");
  a.fix(-1,1806000);check(a.ready(1806000,1800000)==0,"uncertain location is not an outside incident");
  a.fix(0,1807000);check(a.ready(3004000,1800000)==SmartPresenceEngine.IDLE,"inactivity measured independently");
  a.activity(3004000);check(a.ready(3004000,1800000)==0,"interaction resets idle");
  a.tick(10);check(a.ready(10,1800000)==0,"reboot cannot inherit elapsed timers");
  check(SmartPresenceEngine.confidence(100,0,20)==1,"definitely outside");
  check(SmartPresenceEngine.confidence(10,0,20)==-1,"accuracy edge uncertain");
  check(SmartPresenceEngine.confidence(-100,0,20)==0,"definitely inside");
  check(SmartPresenceEngine.confidence(100,0,100)==-1,"bad accuracy");
  double[][] p={{36,59},{36,59.01},{36.01,59.01},{36.01,59}};
  check(SmartPresenceEngine.polygonDistance(36.005,59.005,p)<0,"inside polygon");
  check(SmartPresenceEngine.polygonDistance(36.02,59.02,p)>0,"outside polygon");
  check(SmartPresenceEngine.circleDistance(36,59,36,59,50)<0,"circle inside");
  List<SmartPresenceEngine.Slot> slots=new ArrayList<>();
  slots.add(new SmartPresenceEngine.Slot(2000,3));slots.add(new SmartPresenceEngine.Slot(3000,3));
  SmartPresenceEngine.Slot first=SmartPresenceEngine.issue(slots,2,1000,3,SmartPresenceEngine.GPS_OFF);
  check(first!=null&&first.ts==1000&&slots.size()==2,"risk moves one remaining fallback slot");
  check(SmartPresenceEngine.issue(slots,2,1010,3,SmartPresenceEngine.IDLE)==null,"no overlapping request");
  first.done=true;
  SmartPresenceEngine.Slot second=SmartPresenceEngine.issue(slots,2,1500,3,SmartPresenceEngine.OUTSIDE);
  check(second!=null&&SmartPresenceEngine.consumed(slots)==2,"role quota shared");
  second.done=true;
  check(SmartPresenceEngine.issue(slots,2,4000,3,SmartPresenceEngine.IDLE)==null,"no over quota");
  check(SmartPresenceEngine.issue(new ArrayList<>(),0,1000,3,SmartPresenceEngine.GPS_OFF)==null,"zero quota");
  List<SmartPresenceEngine.Slot> unknown=new ArrayList<>();
  check(SmartPresenceEngine.issue(unknown,6,1000,3,0)==null,"no fabricated random duty");
  check(SmartPresenceEngine.issue(unknown,6,1000,3,SmartPresenceEngine.GPS_OFF)!=null,"GPS incident works even without duty cache");
  List<SmartPresenceEngine.Slot> fallback=new ArrayList<>();
  fallback.add(new SmartPresenceEngine.Slot(1200,3));
  check(SmartPresenceEngine.issue(fallback,1,1200,3,0)!=null,"random fallback on device");
  System.out.println("PASS smart native policy: GPS, location confidence, inactivity, restart, quota, fallback, no overlapping checks");
 }
}
