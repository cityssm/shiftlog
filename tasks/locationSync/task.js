import { debuglog } from 'node:util';
import { hoursToMillis } from '@cityssm/to-millis';
import { Cron } from 'croner';
import exitHook from 'exit-hook';
import addOrUpdateSyncedLocation from '../../database/locations/addOrUpdateSyncedLocation.js';
import getMaximumLocationRecordSyncDateTime from '../../database/locations/getMaximumLocationRecordSyncDateTime.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:tasks:locationSync`);
const systemUserName = 'system';
const syncSource = getConfigProperty('locations.syncSource');
let syncFunction;
if (syncSource === 'arcgis') {
    const importedModule = await import('./arcgis.locationSync.js');
    syncFunction = importedModule.default;
}
async function runSync() {
    if (syncFunction === undefined) {
        debug('No sync function defined; exiting');
        return;
    }
    debug('Running location sync function');
    let locationList = [];
    try {
        locationList = await syncFunction();
        if (locationList === undefined) {
            debug('No locations retrieved from sync function');
            return;
        }
        debug(`Location sync function completed; retrieved ${locationList.length} locations`);
    }
    catch (error) {
        debug('Error occurred during location sync:', error);
    }
    for (const locationToSync of locationList ?? []) {
        await addOrUpdateSyncedLocation(locationToSync, systemUserName);
    }
}
if (syncFunction !== undefined) {
    debug(`Starting location sync task for source: ${syncSource}`);
    const lastRunDateTime = await getMaximumLocationRecordSyncDateTime();
    const cronExpression = '0 1 * * 0';
    const job = new Cron(cronExpression, {}, runSync);
    if (Date.now() - (lastRunDateTime?.getTime() ?? 0) > hoursToMillis(12)) {
        await job.trigger();
    }
    exitHook(() => {
        job.stop();
    });
}
