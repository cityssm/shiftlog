import cluster from 'node:cluster'
import process from 'node:process'
import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE, PROCESS_ID_MAX_DIGITS } from '../debug.config.js'
import type {
  ClearCacheWorkerMessage,
  WorkerMessage
} from '../types/application.types.js'

import { clearApiKeysCache, getCachedApiKeys } from './cache/apiKeys.cache.js'
import { clearSettingsCache } from './cache/settings.cache.js'
import { clearTagAliasesCache } from './cache/tagAliases.cache.js'
import { clearTagsCache } from './cache/tags.cache.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:helpers.cache:${String(process.pid).padEnd(PROCESS_ID_MAX_DIGITS)}`
)

/*
 * Cache Management
 */

export function preloadCaches(): void {
  debug('Preloading caches')
  void getCachedApiKeys()
  debug('Caches preloaded')
}

export const cacheTableNames = [
  'ApplicationSettings',
  'UserSettings',
  'Tags',
  'TagAliases'
] as const

export type CacheTableNames = (typeof cacheTableNames)[number]

export function clearCacheByTableName(
  tableName: CacheTableNames,
  shouldRelayMessage = true
): void {
  switch (tableName) {
    case 'ApplicationSettings': {
      clearSettingsCache()
      break
    }

    case 'TagAliases': {
      clearTagAliasesCache()
      break
    }

    case 'Tags': {
      clearTagsCache()
      break
    }

    case 'UserSettings': {
      clearApiKeysCache()
      break
    }

    // eslint-disable-next-line @typescript-eslint/switch-exhaustiveness-check
    default: {
      // eslint-disable-next-line @typescript-eslint/restrict-template-expressions
      debug(`No cache clearing action for table: ${tableName}`)
      return
    }
  }

  try {
    if (shouldRelayMessage && cluster.isWorker) {
      const workerMessage: ClearCacheWorkerMessage = {
        messageType: 'clearCache',
        tableName,

        sourcePid: process.pid,
        sourceTimeMillis: Date.now(),
        targetProcesses: 'workers'
      }

      debug(`Sending clear cache from worker: ${tableName}`)

      if (process.send !== undefined) {
        process.send(workerMessage)
      }
    }
  } catch {
    // ignore
  }
}

export function clearCaches(): void {
  clearApiKeysCache()
  clearTagsCache()
  clearSettingsCache()
  debug('Caches cleared')
}

process.on('message', (message: WorkerMessage) => {
  if (
    message.messageType !== 'clearCache' ||
    message.sourcePid === process.pid
  ) {
    return
  }

  debug(`Clearing cache: ${(message as ClearCacheWorkerMessage).tableName}`)

  clearCacheByTableName(
    (message as ClearCacheWorkerMessage).tableName as CacheTableNames,
    false
  )
})
