import { debuglog } from 'node:util'

import { Cron } from 'croner'
import exitHook from 'exit-hook'

import permanentlyDeleteRecords from '../../database/cleanup/permanentlyDeleteRecords.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:tasks:databaseCleanup`)

async function runCleanup(): Promise<void> {
  debug('Running database cleanup task')

  try {
    const result = await permanentlyDeleteRecords()

    if (result.success) {
      debug(
        `Database cleanup completed successfully. Deleted ${result.deletedCount} records.`
      )

      if (result.errors.length > 0) {
        debug(
          `Cleanup completed with ${result.errors.length} non-critical errors:`
        )
        for (const error of result.errors) {
          debug(`  - ${error}`)
        }
      }
    } else {
      debug('Database cleanup failed')

      for (const error of result.errors) {
        debug(`  - ${error}`)
      }
    }
  } catch (error) {
    debug('Error occurred during database cleanup:', error)
  }
}

debug('Starting database cleanup task')

// Run the cleanup task on Monday at 2:00 AM
// The task is automatically started and managed by the ScheduledTask class

const cronExpression = '0 2 * * 1' // At 2:00 AM on Monday

const job = new Cron(cronExpression, {}, runCleanup)

debug(
  'Database cleanup task initialized and scheduled for weekly execution on Monday at 2:00 AM'
)

exitHook(() => {
  job.stop()
})
