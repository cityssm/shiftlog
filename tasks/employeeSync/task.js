import { debuglog } from 'node:util';
import { minutesToMillis } from '@cityssm/to-millis';
import { Cron } from 'croner';
import exitHook from 'exit-hook';
import addOrUpdateSyncedEmployee from '../../database/employees/addOrUpdateSyncedEmployee.js';
import getMaximumEmployeeRecordSyncDateTime from '../../database/employees/getMaximumEmployeeRecordSyncDateTime.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:tasks:employeeSync`);
const systemUserName = 'system';
const syncSource = getConfigProperty('employees.syncSource');
let syncFunction;
switch (syncSource) {
    case 'avanti': {
        const importedModule = await import('./avanti.employeeSync.js');
        syncFunction = importedModule.default;
        break;
    }
    case 'pearl': {
        const importedModule = await import('./pearl.employeeSync.js');
        syncFunction = importedModule.default;
        break;
    }
    case 'sql': {
        const importedModule = await import('./sql.employeeSync.js');
        syncFunction = importedModule.default;
        break;
    }
    default: {
        syncFunction = undefined;
    }
}
async function runSync() {
    if (syncFunction === undefined) {
        debug('No sync function defined; exiting');
        return;
    }
    debug('Running employee sync function');
    let employees = [];
    try {
        employees = await syncFunction();
        if (employees === undefined) {
            debug('No employees retrieved from sync function');
            return;
        }
        debug(`Employee sync function completed; retrieved ${employees.length} employees`);
    }
    catch (error) {
        debug('Error occurred during employee sync:', error);
    }
    for (const employeeToSync of employees ?? []) {
        if (employeeToSync.employeeNumber === undefined) {
            continue;
        }
        await addOrUpdateSyncedEmployee(employeeToSync, systemUserName);
    }
}
if (syncFunction !== undefined) {
    debug(`Starting employee sync task for source: ${syncSource}`);
    const lastRunDateTime = await getMaximumEmployeeRecordSyncDateTime();
    const cronExpression = '0 8-16 * * 1-5';
    const job = new Cron(cronExpression, {}, runSync);
    if (Date.now() - (lastRunDateTime?.getTime() ?? 0) > minutesToMillis(45)) {
        await job.trigger();
    }
    exitHook(() => {
        job.stop();
    });
}
