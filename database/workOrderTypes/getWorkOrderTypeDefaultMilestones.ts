import { getShiftLogConnectionPool } from '../../helpers/database.helpers.js'
import type { WorkOrderTypeDefaultMilestone } from '../../types/record.types.js'

export default async function getWorkOrderTypeDefaultMilestones(
  workOrderTypeId: number
): Promise<WorkOrderTypeDefaultMilestone[]> {
  const pool = await getShiftLogConnectionPool()

  const result = await pool
    .request()
    .input('workOrderTypeId', workOrderTypeId)
    // eslint-disable-next-line no-secrets/no-secrets
    .query<WorkOrderTypeDefaultMilestone>(/* sql */ `
      SELECT
        m.workOrderTypeId,
        m.milestoneTitle,
        m.milestoneDescription,
        m.milestoneTypeDataListItemId,
        dli.dataListItem AS milestoneTypeDataListItem,
        m.dueDays,
        m.orderNumber
      FROM
        ShiftLog.WorkOrderTypeMilestones m
        LEFT JOIN ShiftLog.DataListItems dli
          ON m.milestoneTypeDataListItemId = dli.dataListItemId
      WHERE
        m.workOrderTypeId = @workOrderTypeId
      ORDER BY
        m.orderNumber,
        m.milestoneTitle
    `)

  return result.recordset
}
