/* eslint-disable no-await-in-loop */

import process from 'node:process'
import { debuglog } from 'node:util'

import MsGraphMailApi, {
  type MsGraphMailApiConfig,
  MsGraphMailMessageBuilder
} from '@cityssm/ms-graph-mail'
import { minutesToMillis } from '@cityssm/to-millis'
import UniqueTimedEntryQueue from '@cityssm/unique-timed-entry-queue'
import { dateToString, dateToTimePeriodString } from '@cityssm/utils-datetime'
import { Sema } from 'async-sema'
import createDOMPurify from 'dompurify'
import { asyncExitHook } from 'exit-hook'
import { JSDOM } from 'jsdom'
import { marked } from 'marked'

import getWorkOrder from '../../database/workOrders/getWorkOrder.js'
import getWorkOrderMilestones from '../../database/workOrders/getWorkOrderMilestones.js'
import { type WorkOrderNote } from '../../database/workOrders/getWorkOrderNotes.js'
import getWorkOrderSubscribers from '../../database/workOrders/getWorkOrderSubscribers.js'
import { DEBUG_NAMESPACE } from '../../debug.config.js'
import {
  getApplicationUrl,
  getWorkOrderUrl
} from '../../helpers/application.helpers.js'
import { getCachedSettingValue } from '../../helpers/cache/settings.cache.js'
import { getConfigProperty } from '../../helpers/config.helpers.js'
import type {
  SendNotificationWorkerMessage,
  WorkerMessage
} from '../../types/application.types.js'
import type { WorkOrderAttachment } from '../../types/record.types.js'
import type { NotificationQueueType } from '../notifications/types.js'

import { sendEmailIntervalMillis } from './constants.js'
import {
  isBlockedToEmailAddress,
  isEmailAddress,
  isNoReplyEmailAddress
} from './helpers/emailAddress.helpers.js'
import { messageHeaderString } from './helpers/messageText.helpers.js'
import { getWorkOrderNotesAndAttachments } from './helpers/related.helpers.js'

const msGraphMailConfig = getConfigProperty('connectors.msGraph')

const DOMPurify = createDOMPurify(new JSDOM('').window)

const debug = debuglog(`${DEBUG_NAMESPACE}:tasks.workOrderMsGraph:sendEmail`)

const workOrderQueue = new UniqueTimedEntryQueue(sendEmailIntervalMillis)

const notificationQueueTypes = new Set<Partial<NotificationQueueType>>([
  'workOrder.create',
  'workOrder.update'
])

const isRunningSemaphore = new Sema(1)

let shouldRunAgain = false

export async function sendEmail(): Promise<void> {
  if ((await getCachedSettingValue('msGraph.enabled')) !== 'true') {
    debug('Microsoft Graph integration is disabled. Skipping email send.')
    workOrderQueue.clear()
    return
  }

  if (isRunningSemaphore.tryAcquire() === undefined) {
    debug('Previous sendEmail task still running, skipping this run')
    shouldRunAgain = true
    return
  }

  shouldRunAgain = false

  debug('Starting Send Email task')

  const msGraphApi = new MsGraphMailApi(
    msGraphMailConfig as MsGraphMailApiConfig
  )

  while (!workOrderQueue.isEmpty()) {
    const workOrderId = workOrderQueue.dequeue()

    if (workOrderId === undefined) {
      continue
    }

    debug(`Processing notifications for work order ID ${workOrderId}`)

    /*
     * Get the work order
     */

    const workOrder = await getWorkOrder(workOrderId)

    if (workOrder === undefined) {
      debug(`Work order ID ${workOrderId} not found, skipping`)
      continue
    }

    if (workOrder.workOrderIsMuted) {
      debug(`Work order ID ${workOrderId} is muted, skipping`)
      continue
    }

    const bccEmailAddresses = new Set<string>()

    if (
      workOrder.requestorIsSubscribed &&
      isEmailAddress(workOrder.requestorContactInfo) &&
      !isNoReplyEmailAddress(workOrder.requestorContactInfo) &&
      !(await isBlockedToEmailAddress(workOrder.requestorContactInfo))
    ) {
      bccEmailAddresses.add(workOrder.requestorContactInfo)
    }

    /*
     * Get the subscribers
     */

    const workOrderSubscribers = await getWorkOrderSubscribers(workOrderId)

    for (const subscriber of workOrderSubscribers) {
      if (
        isEmailAddress(subscriber.subscriberEmailAddress) &&
        !isNoReplyEmailAddress(subscriber.subscriberEmailAddress) &&
        !(await isBlockedToEmailAddress(subscriber.subscriberEmailAddress))
      ) {
        bccEmailAddresses.add(subscriber.subscriberEmailAddress)
      }
    }

    if (bccEmailAddresses.size === 0) {
      debug(
        `No valid email addresses to send notification for work order ID ${workOrderId}, skipping`
      )
      continue
    }

    /*
     * Track the last updater
     */

    let lastUpdateUser = workOrder.recordUpdate_userName as string
    let lastUpdateDateTimeMillis = (
      workOrder.recordUpdate_dateTime as Date
    ).getTime()

    /*
     * Get the work order notes to include in the email
     */

    const workOrderNotesAndAttachments =
      await getWorkOrderNotesAndAttachments(workOrderId)

    /*
     * Build the email
     */

    const messageToSend = new MsGraphMailMessageBuilder()
      .addBccRecipients([...bccEmailAddresses])
      .withSubject(
        `[#${workOrder.workOrderNumber}]: ${workOrder.workOrderTitle}`
      )
      .withBody(
        /* html */ `
          <p style="font-style: italic; color: gray;">
            ${messageHeaderString}
          </p>
        `,
        'html'
      )

    if (workOrderNotesAndAttachments.length > 0) {
      messageToSend.appendToBody(
        /* html */ `
          <h2>Notes:</h2>
        `,
        'html'
      )

      for (const [
        index,
        noteOrAttachment
      ] of workOrderNotesAndAttachments.entries()) {
        let noteBody: string = ''

        if (noteOrAttachment.hasOwnProperty('noteText')) {
          noteBody = DOMPurify.sanitize(
            await marked.parse((noteOrAttachment as WorkOrderNote).noteText)
          )
        } else {
          const attachmentUrl = `${getApplicationUrl()}/attachments/${getConfigProperty('workOrders.router')}/${(noteOrAttachment as WorkOrderAttachment).workOrderAttachmentId}/${(noteOrAttachment as WorkOrderAttachment).accessKey}/download`

          noteBody = /* html */ `
            📄
            <a href="${attachmentUrl}" rel="noopener noreferrer" target="_blank">
              ${DOMPurify.sanitize((noteOrAttachment as WorkOrderAttachment).attachmentFileName)}
            </a>`
        }

        messageToSend.appendToBody(
          /* html */ `
            <h3>
              ${noteOrAttachment.recordCreate_userName} -
              ${dateToString(noteOrAttachment.recordCreate_dateTime as Date)}
              ${dateToTimePeriodString(noteOrAttachment.recordCreate_dateTime as Date)}:
            </h3>
            <div>
            ${noteBody}
            </div>
          `,
          'html'
        )

        if (index < workOrderNotesAndAttachments.length - 1) {
          messageToSend.appendToBody('<hr />', 'html')
        }

        if (
          noteOrAttachment.recordUpdate_dateTime.getTime() >
          lastUpdateDateTimeMillis
        ) {
          lastUpdateDateTimeMillis =
            noteOrAttachment.recordUpdate_dateTime.getTime()
          lastUpdateUser = noteOrAttachment.recordUpdate_userName
        }
      }
    }

    messageToSend.appendToBody(
      /* html */ `
        <div style="padding: 10px; border: 1px solid #333; margin-top: 20px;">
          <h1>${workOrder.workOrderNumber}</h1>
          ${
            workOrder.workOrderCloseDateTime === null
              ? '' // `<p style="color: green; font-weight: bold;">OPEN</p>`
              : `<p style="color: red; font-weight: bold;">CLOSED</p>`
          }
          <p>
            <b>${getConfigProperty('workOrders.sectionNameSingular')} Type:</b>
            ${workOrder.workOrderType}
          </p>
          <p>
            <b>${getConfigProperty('workOrders.sectionNameSingular')} Details:</b><br />
            ${DOMPurify.sanitize(await marked.parse(workOrder.workOrderDetails))}
          </p>
          ${workOrder.assignedToId === null ? '' : `<p><b>Assigned To:</b> ${workOrder.assignedToName}</p>`}
          <p>
            <a href="${getWorkOrderUrl(workOrder.workOrderId)}" rel="noopener noreferrer" target="_blank">
              View ${getConfigProperty('workOrders.sectionNameSingular')}
            </a>
          </p>
        </div>
      `,
      'html'
    )

    /*
     * Include the assigned user's email address in BCC if it's valid
     * and the assigned to wasn't the last person to update the work order.
     */

    if (
      workOrder.assignedToEmailAddress !== undefined &&
      isEmailAddress(workOrder.assignedToEmailAddress) &&
      !isNoReplyEmailAddress(workOrder.assignedToEmailAddress) &&
      !(await isBlockedToEmailAddress(workOrder.assignedToEmailAddress)) &&
      workOrder.assignedToUserName !== lastUpdateUser &&
      workOrder.assignedToEmailAddress !== lastUpdateUser
    ) {
      messageToSend.addBccRecipient(workOrder.assignedToEmailAddress)
    }

    /*
     * Include any milestone assigned to email address in BCC if it's valid
     * and the milestone wasn't the last to update the work order.
     */

    const workOrderMilestones = await getWorkOrderMilestones(workOrderId)

    for (const milestone of workOrderMilestones) {
      if (
        milestone.milestoneCompleteDateTime !== null &&
        milestone.assignedToEmailAddress !== null &&
        isEmailAddress(milestone.assignedToEmailAddress) &&
        !isNoReplyEmailAddress(milestone.assignedToEmailAddress) &&
        !(await isBlockedToEmailAddress(milestone.assignedToEmailAddress)) &&
        milestone.assignedToEmailAddress !== lastUpdateUser
      ) {
        messageToSend.addBccRecipient(milestone.assignedToEmailAddress)
      }
    }

    /*
     * Send the email
     */

    try {
      const message = messageToSend.build()

      if (
        message.bccRecipients === undefined ||
        message.bccRecipients.length === 0
      ) {
        debug(
          `No BCC recipients for work order ID ${workOrderId} after building message, skipping send`
        )
        continue
      }

      await msGraphApi.sendMessage(message)
    } catch (error) {
      debug(
        `Error sending email for work order ID ${workOrderId}: ${
          (error as Error).message
        }`
      )
    }
  }

  debug('Send Email task completed')
  isRunningSemaphore.release()

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (!shouldRunAgain) {
    return
  }

  debug('Running Send Email again to process queued entries')
  await sendEmail()
}

process.on('message', (message: WorkerMessage) => {
  if (
    message.messageType === 'sendNotification' &&
    notificationQueueTypes.has(
      (message as SendNotificationWorkerMessage).notificationQueue
    )
  ) {
    debug(
      `Queuing notification for work order ID ${(message as SendNotificationWorkerMessage).recordId}`
    )

    workOrderQueue.enqueue((message as SendNotificationWorkerMessage).recordId)
  }
})

asyncExitHook(
  async () => {
    workOrderQueue.enqueuePending()
    await sendEmail()
  },
  {
    wait: minutesToMillis(1)
  }
)
