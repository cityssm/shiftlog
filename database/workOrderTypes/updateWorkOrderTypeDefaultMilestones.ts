/* eslint-disable no-secrets/no-secrets */

import { getConfigProperty } from '../../helpers/config.helpers.js'
import { getShiftLogConnectionPool } from '../../helpers/database.helpers.js'

export interface DefaultMilestoneUpdate {
  dueDays?: number | null
  milestoneDescription: string
  milestoneTitle: string
  milestoneTypeDataListItemId?: number | null
  orderNumber: number
}

export default async function updateWorkOrderTypeDefaultMilestones(
  workOrderTypeId: number,
  defaultMilestones: DefaultMilestoneUpdate[]
): Promise<boolean> {
  const pool = await getShiftLogConnectionPool()

  // Delete existing default milestones
  await pool
    .request()
    .input('instance', getConfigProperty('application.instance'))
    .input('workOrderTypeId', workOrderTypeId)
    .query(/* sql */ `
      DELETE FROM ShiftLog.WorkOrderTypeMilestones
      WHERE
        workOrderTypeId = @workOrderTypeId
    `)

  // Insert new default milestones
  for (const milestone of defaultMilestones) {
    const trimmedTitle = milestone.milestoneTitle.trim()
    const trimmedDescription = milestone.milestoneDescription.trim()

    if (trimmedTitle !== '' && trimmedTitle.length <= 100) {
      // eslint-disable-next-line no-await-in-loop
      await pool
        .request()
        .input('workOrderTypeId', workOrderTypeId)
        .input('milestoneTitle', trimmedTitle)
        .input('milestoneDescription', trimmedDescription)
        .input(
          'milestoneTypeDataListItemId',
          milestone.milestoneTypeDataListItemId ?? null
        )
        .input('dueDays', milestone.dueDays ?? null)
        .input('orderNumber', milestone.orderNumber)
        .query(/* sql */ `
          INSERT INTO
            ShiftLog.WorkOrderTypeMilestones (
              workOrderTypeId,
              milestoneTitle,
              milestoneDescription,
              milestoneTypeDataListItemId,
              dueDays,
              orderNumber
            )
          VALUES
            (
              @workOrderTypeId,
              @milestoneTitle,
              @milestoneDescription,
              (
                SELECT
                  dataListItemId
                FROM
                  ShiftLog.DataListItems
                WHERE
                  dataListItemId = @milestoneTypeDataListItemId
                  AND instance = @instance
                  AND dataListKey = 'milestoneTypes'
              ),
              @dueDays,
              @orderNumber
            )
        `)
    }
  }

  return true
}
