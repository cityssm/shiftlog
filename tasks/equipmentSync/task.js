import { debuglog } from 'node:util';
import { minutesToMillis } from '@cityssm/to-millis';
import { Cron } from 'croner';
import exitHook from 'exit-hook';
import addOrUpdateSyncedEquipment from '../../database/equipment/addOrUpdateSyncedEquipment.js';
import getMaximumEquipmentRecordSyncDateTime from '../../database/equipment/getMaximumEquipmentRecordSyncDateTime.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:tasks:equipmentSync`);
const systemUserName = 'system';
const syncSource = getConfigProperty('equipment.syncSource');
let syncFunction;
if (syncSource === 'pearl') {
    const importedModule = await import('./pearl.equipmentSync.js');
    syncFunction = importedModule.default;
}
else if (syncSource === 'sql') {
    const importedModule = await import('./sql.equipmentSync.js');
    syncFunction = importedModule.default;
}
async function runSync() {
    if (syncFunction === undefined) {
        debug('No sync function defined; exiting');
        return;
    }
    debug('Running equipment sync function');
    let equipmentList = [];
    try {
        equipmentList = await syncFunction();
        if (equipmentList === undefined) {
            debug('No equipment retrieved from sync function');
            return;
        }
        debug(`Equipment sync function completed; retrieved ${equipmentList.length} pieces of equipment`);
    }
    catch (error) {
        debug('Error occurred during equipment sync:', error);
    }
    for (const equipmentToSync of equipmentList ?? []) {
        if (equipmentToSync.equipmentNumber === undefined) {
            continue;
        }
        await addOrUpdateSyncedEquipment(equipmentToSync, systemUserName);
    }
}
if (syncFunction !== undefined) {
    debug(`Starting equipment sync task for source: ${syncSource}`);
    const lastRunDateTime = await getMaximumEquipmentRecordSyncDateTime();
    const cronExpression = '15 8-16 * * 1-5';
    const job = new Cron(cronExpression, {}, runSync);
    if (Date.now() - (lastRunDateTime?.getTime() ?? 0) > minutesToMillis(45)) {
        await job.trigger();
    }
    exitHook(() => {
        job.stop();
    });
}
