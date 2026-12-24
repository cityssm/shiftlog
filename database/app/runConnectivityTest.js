import { setTimeout as delay } from 'node:timers/promises';
import { debuglog } from 'node:util';
import { millisecondsInOneHour, secondsToMillis } from '@cityssm/to-millis';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getShiftLogConnectionPool } from '../../helpers/database.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:database:runConnectivityTest`);
export default async function runConnectivityTest() {
    try {
        const pool = await getShiftLogConnectionPool();
        const result = await pool.request().query(`
      SELECT
        1 AS test
    `);
        return result.recordset.length === 1 && result.recordset[0].test === 1;
    }
    catch {
        debug('Database connectivity test failed');
        return false;
    }
}
const retryIntervalSeconds = 5;
const retryIntervalMs = secondsToMillis(retryIntervalSeconds);
const maxRetries = Math.floor(millisecondsInOneHour / retryIntervalMs);
export async function runConnectivityTestUntilSuccess() {
    let isConnected = false;
    let retryCount = 0;
    while (!isConnected) {
        isConnected = await runConnectivityTest();
        if (isConnected) {
            continue;
        }
        debug(`Database not yet available, retrying in ${retryIntervalSeconds} seconds...`);
        retryCount += 1;
        if (retryCount >= maxRetries) {
            throw new Error('Maximum database connectivity retry attempts reached.');
        }
        await delay(retryIntervalMs);
    }
}
