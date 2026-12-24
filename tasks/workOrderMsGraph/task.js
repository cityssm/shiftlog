import process from 'node:process';
import { debuglog } from 'node:util';
import { millisecondsInOneMinute } from '@cityssm/to-millis';
import { asyncExitHook } from 'exit-hook';
import { clearIntervalAsync, setIntervalAsync } from 'set-interval-async/fixed';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { clearCacheByTableName } from '../../helpers/cache.helpers.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
import { checkEmail } from './checkEmail.task.js';
import { checkEmailIntervalMillis, sendEmailIntervalMillis } from './constants.js';
import { sendEmail } from './sendEmail.task.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:tasks.workOrderMsGraph`);
if (getConfigProperty('connectors.msGraph') !== undefined) {
    await checkEmail();
    const checkEmailInterval = setIntervalAsync(checkEmail, checkEmailIntervalMillis);
    const sendEmailInterval = setIntervalAsync(sendEmail, sendEmailIntervalMillis);
    asyncExitHook(async () => {
        await clearIntervalAsync(checkEmailInterval);
        await clearIntervalAsync(sendEmailInterval);
    }, {
        wait: millisecondsInOneMinute
    });
}
process.on('message', (message) => {
    if (message.messageType !== 'clearCache' ||
        message.sourcePid === process.pid) {
        return;
    }
    debug(`Clearing cache: ${message.tableName}`);
    clearCacheByTableName(message.tableName, false);
});
