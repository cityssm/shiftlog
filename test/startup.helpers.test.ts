import assert from 'node:assert'
import { describe, it } from 'node:test'

import {
  REQUIRED_SYSTEM_LISTS,
  validateSystemLists
} from '../helpers/startup.helpers.js'

await describe('startup.helpers', async () => {
  await it('requires the work order milestone types system list', () => {
    assert.equal(
      REQUIRED_SYSTEM_LISTS.milestoneTypes,
      'Work Orders - Milestone Types'
    )
  })

  await it('validateSystemLists() should validate that all required system lists exist', async () => {
    // This test assumes the database has been properly initialized
    // It will throw an error if any system lists are missing
    await assert.doesNotReject(async () => {
      await validateSystemLists()
    })
  })
})
