import {runWorkWatchdog,WORK_WATCHDOG_INTERVAL_MS} from './workWatchdog';
export const GPS_WORK_WATCHDOG_INTERVAL_MS=WORK_WATCHDOG_INTERVAL_MS;
export const runGpsWorkWatchdog=options=>runWorkWatchdog(options);
