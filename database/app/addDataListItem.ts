import { debuglog } from 'node:util'

import { DEBUG_NAMESPACE } from '../../debug.config.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import { getShiftLogConnectionPool } from '../../helpers/database.helpers.js'

const debug = debuglog(`${DEBUG_NAMESPACE}:database:addDataListItem`)

export type AddDataListItemForm = {
  colorHex?: string
  dataListItem: string
  dataListKey: string
  iconClass?: string
  userGroupId?: number | string | null
  userName: string
}

export default async function addDataListItem(
  form: AddDataListItemForm
): Promise<boolean> {
  const pool = await getShiftLogConnectionPool()

  // Sanitize colorHex (must be 6 hex digits)
  const colorHexTrimmed = (form.colorHex ?? '').trim().slice(-6)
  const colorHex = /^[\da-f]{6}$/i.test(colorHexTrimmed)
    ? colorHexTrimmed
    : '000000'

  // Sanitize iconClass (only allow lowercase letters, hyphens, and numbers for Font Awesome classes)
  const iconClassTrimmed = (form.iconClass ?? '').trim()
  const iconClass = /^[\d\-a-z]+$/.test(iconClassTrimmed)
    ? iconClassTrimmed
    : 'circle'

  // Check for existing item
  const existingDataListItemResult = await pool
    .request()
    .input('instance', getConfigProperty('application.instance'))
    .input('dataListKey', form.dataListKey)
    .input('dataListItem', form.dataListItem)
    .query<{
      dataListItemId: number
      recordDelete_dateTime: Date | null
    }>(/* sql */ `
      SELECT
        dataListItemId,
        recordDelete_dateTime
      FROM
        ShiftLog.DataListItems
      WHERE
        instance = @instance
        AND dataListKey = @dataListKey
        AND dataListItem = @dataListItem
    `)

  if (existingDataListItemResult.recordset.length > 0) {
    // Check if deleted
    const existingDataListItem = existingDataListItemResult.recordset[0]

    if (existingDataListItem.recordDelete_dateTime !== null) {
      // Undelete
      try {
        await pool
          .request()
          .input('dataListItemId', existingDataListItem.dataListItemId)
          .input('userName', form.userName)
          .query(/* sql */ `
            UPDATE ShiftLog.DataListItems
            SET
              recordDelete_userName = NULL,
              recordDelete_dateTime = NULL,
              recordUpdate_userName = @userName,
              recordUpdate_dateTime = GETDATE()
            WHERE
              dataListItemId = @dataListItemId
          `)
        return true
      } catch (error) {
        debug('Error undeleting data list item:', error)
        return false
      }
    }

    // Already exists
    return false
  }

  try {
    await pool
      .request()
      .input('instance', getConfigProperty('application.instance'))
      .input('dataListKey', form.dataListKey)
      .input('dataListItem', form.dataListItem)
      .input('colorHex', colorHex)
      .input('iconClass', iconClass)
      .input(
        'userGroupId',
        (form.userGroupId ?? '') === '' ? null : form.userGroupId
      )
      .input('userName', form.userName)
      .query(/* sql */ `
        INSERT INTO
          ShiftLog.DataListItems (
            instance,
            dataListKey,
            dataListItem,
            colorHex,
            iconClass,
            userGroupId,
            orderNumber,
            recordCreate_userName,
            recordUpdate_userName
          )
        SELECT
          @instance,
          @dataListKey,
          @dataListItem,
          @colorHex,
          @iconClass,
          @userGroupId,
          COALESCE(MAX(orderNumber) + 1, 0),
          @userName,
          @userName
        FROM
          ShiftLog.DataListItems
        WHERE
          dataListKey = @dataListKey
          AND instance = @instance
          AND recordDelete_dateTime IS NULL
      `)

    return true
  } catch (error) {
    debug('Error adding data list item:', error)
    return false
  }
}
