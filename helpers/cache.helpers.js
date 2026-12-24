import cluster from 'node:cluster';
import process from 'node:process';
import { debuglog } from 'node:util';
import { DEBUG_NAMESPACE, PROCESS_ID_MAX_DIGITS } from '../debug.config.js';
import { clearApiKeysCache, getCachedApiKeys } from './cache/apiKeys.cache.js';
import { clearSettingsCache } from './cache/settings.cache.js';
import { clearTagAliasesCache } from './cache/tagAliases.cache.js';
import { clearTagsCache } from './cache/tags.cache.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:helpers.cache:${String(process.pid).padEnd(PROCESS_ID_MAX_DIGITS)}`);
export function preloadCaches() {
    debug('Preloading caches');
    void getCachedApiKeys();
    debug('Caches preloaded');
}
export const cacheTableNames = [
    'ApplicationSettings',
    'UserSettings',
    'Tags',
    'TagAliases'
];
export function clearCacheByTableName(tableName, shouldRelayMessage = true) {
    switch (tableName) {
        case 'ApplicationSettings': {
            clearSettingsCache();
            break;
        }
        case 'TagAliases': {
            clearTagAliasesCache();
            break;
        }
        case 'Tags': {
            clearTagsCache();
            break;
        }
        case 'UserSettings': {
            clearApiKeysCache();
            break;
        }
        default: {
            debug(`No cache clearing action for table: ${tableName}`);
            return;
        }
    }
    try {
        if (shouldRelayMessage && cluster.isWorker) {
            const workerMessage = {
                messageType: 'clearCache',
                tableName,
                sourcePid: process.pid,
                sourceTimeMillis: Date.now(),
                targetProcesses: 'workers'
            };
            debug(`Sending clear cache from worker: ${tableName}`);
            if (process.send !== undefined) {
                process.send(workerMessage);
            }
        }
    }
    catch {
    }
}
export function clearCaches() {
    clearApiKeysCache();
    clearTagsCache();
    clearSettingsCache();
    debug('Caches cleared');
}
process.on('message', (message) => {
    if (message.messageType !== 'clearCache' ||
        message.sourcePid === process.pid) {
        return;
    }
    debug(`Clearing cache: ${message.tableName}`);
    clearCacheByTableName(message.tableName, false);
});
