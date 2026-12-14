import getAssignedToList from '../../database/assignedTo/getAssignedToList.js';
import getWorkOrder from '../../database/workOrders/getWorkOrder.js';
import getWorkOrderMilestoneTypeDataListItems from '../../database/workOrders/getWorkOrderMilestoneTypeDataListItems.js';
import getWorkOrderPriorityDataListItems from '../../database/workOrders/getWorkOrderPriorityDataListItems.js';
import getWorkOrderStatusDataListItems from '../../database/workOrders/getWorkOrderStatusDataListItems.js';
import getWorkOrderSubscribers from '../../database/workOrders/getWorkOrderSubscribers.js';
import getWorkOrderTags from '../../database/workOrders/getWorkOrderTags.js';
import getWorkOrderThumbnailAttachment from '../../database/workOrders/getWorkOrderThumbnailAttachment.js';
import getWorkOrderTypes from '../../database/workOrderTypes/getWorkOrderTypes.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
const redirectRoot = `${getConfigProperty('reverseProxy.urlPrefix')}/${getConfigProperty('workOrders.router')}`;
export default async function handler(request, response) {
    const workOrder = await getWorkOrder(request.params.workOrderId, request.session.user?.userName);
    if (workOrder === undefined) {
        response.redirect(`${redirectRoot}/?error=notFound`);
        return;
    }
    else if (workOrder.workOrderCloseDateTime !== null) {
        response.redirect(`${redirectRoot}/${workOrder.workOrderId}?error=recordClosed`);
        return;
    }
    const thumbnailAttachment = await getWorkOrderThumbnailAttachment(request.params.workOrderId);
    const workOrderTags = await getWorkOrderTags(request.params.workOrderId);
    const workOrderSubscribers = await getWorkOrderSubscribers(request.params.workOrderId);
    const workOrderTypes = await getWorkOrderTypes(request.session.user);
    const workOrderStatuses = await getWorkOrderStatusDataListItems(request.session.user);
    const workOrderPriorities = await getWorkOrderPriorityDataListItems(request.session.user);
    const assignedToOptions = await getAssignedToList(request.session.user?.userName);
    const workOrderMilestoneTypes = await getWorkOrderMilestoneTypeDataListItems(request.session.user);
    response.render('workOrders/edit', {
        headTitle: `${getConfigProperty('workOrders.sectionNameSingular')} #${workOrder.workOrderNumber}`,
        section: 'workOrders',
        isCreate: false,
        isEdit: true,
        workOrder,
        thumbnailAttachment,
        workOrderSubscribers,
        workOrderTags,
        assignedToOptions,
        workOrderMilestoneTypes,
        workOrderStatuses,
        workOrderPriorities,
        workOrderTypes
    });
}
