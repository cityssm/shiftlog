import { getConfigProperty } from '../../helpers/config.helpers.js';
import { getShiftLogConnectionPool } from '../../helpers/database.helpers.js';
export default async function getWorkOrderTypeDefaultMilestones(workOrderTypeId) {
    const pool = await getShiftLogConnectionPool();
    const result = await pool
        .request()
        .input('instance', getConfigProperty('application.instance'))
        .input('workOrderTypeId', workOrderTypeId)
        .query(`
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
          AND dli.instance = @instance
          AND dli.dataListKey = 'milestoneTypes'
      WHERE
        m.workOrderTypeId = @workOrderTypeId
      ORDER BY
        m.orderNumber,
        m.milestoneTitle
    `);
    return result.recordset;
}
