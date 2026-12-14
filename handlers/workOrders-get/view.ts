import { millisecondsInOneDay } from '@cityssm/to-millis'
import type { Request, Response } from 'express'

import getWorkOrder from '../../database/workOrders/getWorkOrder.js'
import getWorkOrderSubscribers from '../../database/workOrders/getWorkOrderSubscribers.js'
import getWorkOrderTags from '../../database/workOrders/getWorkOrderTags.js'
import getWorkOrderThumbnailAttachment from '../../database/workOrders/getWorkOrderThumbnailAttachment.js'
import getWorkOrderType from '../../database/workOrderTypes/getWorkOrderType.js'
import { getCachedSettingValue } from '../../helpers/cache/settings.cache.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import type { WorkOrderType } from '../../types/record.types.js'

import type { WorkOrderEditResponse } from './types.js'

const redirectRoot = `${getConfigProperty('reverseProxy.urlPrefix')}/${getConfigProperty('workOrders.router')}`

export default async function handler(
  request: Request<
    { workOrderId: string },
    unknown,
    unknown,
    { error?: string }
  >,
  response: Response
): Promise<void> {
  const workOrder = await getWorkOrder(
    request.params.workOrderId,
    request.session.user?.userName
  )

  if (workOrder === undefined) {
    response.redirect(`${redirectRoot}/?error=notFound`)
    return
  }

  const workOrderType = (await getWorkOrderType(
    workOrder.workOrderTypeId,
    request.session.user,
    true
  )) as WorkOrderType

  // Get thumbnail attachment
  const thumbnailAttachment = await getWorkOrderThumbnailAttachment(
    request.params.workOrderId
  )

  const workOrderTags = await getWorkOrderTags(request.params.workOrderId)

  const workOrderSubscribers = await getWorkOrderSubscribers(request.params.workOrderId)

  // Check if work order can be reopened
  let canReopen = false
  if (
    workOrder.workOrderCloseDateTime !== null &&
    workOrder.workOrderCloseDateTime !== undefined &&
    (request.session.user?.userProperties.workOrders.canUpdate ?? false)
  ) {
    const reopenWindowDays = Number.parseInt(
      await getCachedSettingValue('workOrders.reopenWindowDays'),
      10
    )

    if (reopenWindowDays > 0) {
      const closeDateTime = new Date(workOrder.workOrderCloseDateTime)
      const now = new Date()
      const daysSinceClosed =
        (now.getTime() - closeDateTime.getTime()) / millisecondsInOneDay

      canReopen = daysSinceClosed <= reopenWindowDays
    }
  }

  response.render('workOrders/edit', {
    headTitle: `${getConfigProperty('workOrders.sectionNameSingular')} #${
      workOrder.workOrderNumber
    }`,
    section: 'workOrders',

    isCreate: false,
    isEdit: false,

    canReopen,
    workOrder,
    thumbnailAttachment,
    workOrderSubscribers,
    workOrderTags,

    assignedToOptions: [],
    workOrderMilestoneTypes: [],
    workOrderStatuses: [],
    workOrderPriorities: [],
    workOrderTypes: [workOrderType]
  } satisfies WorkOrderEditResponse)
}
