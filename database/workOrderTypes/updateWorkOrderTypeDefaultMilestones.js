import { getShiftLogConnectionPool } from '../../helpers/database.helpers.js';
export default async function updateWorkOrderTypeDefaultMilestones(workOrderTypeId, defaultMilestones) {
    const pool = await getShiftLogConnectionPool();
    await pool
        .request()
        .input('workOrderTypeId', workOrderTypeId)
        .query(`
      DELETE FROM ShiftLog.WorkOrderTypeMilestones
      WHERE
        workOrderTypeId = @workOrderTypeId
    `);
    for (const milestone of defaultMilestones) {
        const trimmedTitle = milestone.milestoneTitle.trim();
        const trimmedDescription = milestone.milestoneDescription.trim();
        if (trimmedTitle !== '' && trimmedTitle.length <= 100) {
            await pool
                .request()
                .input('workOrderTypeId', workOrderTypeId)
                .input('milestoneTitle', trimmedTitle)
                .input('milestoneDescription', trimmedDescription)
                .input('milestoneTypeDataListItemId', milestone.milestoneTypeDataListItemId ?? null)
                .input('dueDays', milestone.dueDays ?? null)
                .input('orderNumber', milestone.orderNumber)
                .query(`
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
              @milestoneTypeDataListItemId,
              @dueDays,
              @orderNumber
            )
        `);
        }
    }
    return true;
}
