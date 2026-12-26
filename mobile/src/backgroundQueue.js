import * as BackgroundTask from 'expo-background-task';
import * as TaskManager from 'expo-task-manager';
import {AppState,Platform} from 'react-native';
import Constants from 'expo-constants';
import {runOfflineQueueSync} from './offlineBootstrap';
import {flushDailyTelemetry} from './telemetryAggregation';

export const BACKGROUND_QUEUE_TASK='khatyar-offline-delivery-v1';
export const DAILY_TELEMETRY_TASK='khatyar-daily-telemetry-v1';
const supported=Platform.OS==='android'&&Constants.appOwnership!=='expo'&&Constants.executionEnvironment!=='storeClient';
let registrations=Promise.resolve();

// Define at module scope: Expo can load this bundle without mounting any UI.
// WorkManager keeps this task registered when the screen is off, GPS is
// disabled or shift tracking has stopped. Android chooses actual wake times.
if(supported&&!TaskManager.isTaskDefined(BACKGROUND_QUEUE_TASK)){
  TaskManager.defineTask(BACKGROUND_QUEUE_TASK,async({error}={})=>{
    if(error)return BackgroundTask.BackgroundTaskResult.Failed;
    try{
      await runOfflineQueueSync({allowBackground:true,headless:true});
      await flushDailyTelemetry().catch(()=>{});
      return BackgroundTask.BackgroundTaskResult.Success;
    }catch{
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}
// A separate daily worker ensures summaries are uploaded while the user is
// absent. Android may defer execution for battery policy; the local outbox and
// retry backoff make the upload idempotent when the worker eventually runs.
if(supported&&!TaskManager.isTaskDefined(DAILY_TELEMETRY_TASK)){
  TaskManager.defineTask(DAILY_TELEMETRY_TASK,async({error}={})=>{
    if(error)return BackgroundTask.BackgroundTaskResult.Failed;
    try{await flushDailyTelemetry();return BackgroundTask.BackgroundTaskResult.Success;}
    catch{return BackgroundTask.BackgroundTaskResult.Failed;}
  });
}

function serialize(fn){
  const next=registrations.catch(()=>{}).then(fn);
  registrations=next;
  return next;
}
export function registerBackgroundQueue(){
  if(!supported||AppState.currentState!=='active')return Promise.resolve(false);
  return serialize(async()=>{
    // Do not register during headless launch or re-register a running worker.
    if(AppState.currentState!=='active')return false;
    if(!await TaskManager.isTaskRegisteredAsync(BACKGROUND_QUEUE_TASK)){
      await BackgroundTask.registerTaskAsync(BACKGROUND_QUEUE_TASK,{minimumInterval:15});
    }
    if(!await TaskManager.isTaskRegisteredAsync(DAILY_TELEMETRY_TASK)){
      await BackgroundTask.registerTaskAsync(DAILY_TELEMETRY_TASK,{minimumInterval:1440});
    }
    return true;
  });
}
export function unregisterBackgroundQueue(){
  if(!supported)return Promise.resolve(false);
  return serialize(async()=>{
    if(await TaskManager.isTaskRegisteredAsync(BACKGROUND_QUEUE_TASK))
      await BackgroundTask.unregisterTaskAsync(BACKGROUND_QUEUE_TASK);
    if(await TaskManager.isTaskRegisteredAsync(DAILY_TELEMETRY_TASK))
      await BackgroundTask.unregisterTaskAsync(DAILY_TELEMETRY_TASK);
    return true;
  });
}
