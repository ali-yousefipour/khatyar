import {runWorkWatchdog,WORK_WATCHDOG_INTERVAL_MS} from './workWatchdog';
export const INTERNET_WORK_WATCHDOG_INTERVAL_MS=WORK_WATCHDOG_INTERVAL_MS;
export const runInternetWorkWatchdog=options=>runWorkWatchdog(options);
