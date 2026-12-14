/* eslint-disable max-lines */

import type { BulmaJS } from '@cityssm/bulma-js/types.js'
import type { CityssmGlobal } from '@cityssm/bulma-webapp-js/types.js'
import type FlatPickr from 'flatpickr'

import type { DoCreateWorkOrderMilestoneResponse } from '../../handlers/workOrders-post/doCreateWorkOrderMilestone.js'
import type { DoDeleteWorkOrderMilestoneResponse } from '../../handlers/workOrders-post/doDeleteWorkOrderMilestone.js'
import type { DoGetWorkOrderMilestonesResponse } from '../../handlers/workOrders-post/doGetWorkOrderMilestones.js'
import type { DoUpdateWorkOrderMilestoneResponse } from '../../handlers/workOrders-post/doUpdateWorkOrderMilestone.js'
import type { DoUpdateWorkOrderMilestoneOrderResponse } from '../../handlers/workOrders-post/doUpdateWorkOrderMilestoneOrder.js'
import type { WorkOrderMilestone } from '../../types/record.types.js'

import type { ShiftLogGlobal } from './types.js'

interface AssignedToOption {
  assignedToId: number
  assignedToName: string
}

interface DataListItemOption {
  dataListItem: string
  dataListItemId: number
}

declare const exports: {
  shiftLog: ShiftLogGlobal

  isEdit: boolean

  assignedToOptions: AssignedToOption[]
  workOrderMilestoneTypes: DataListItemOption[]
  workOrderAssignedToId: number | null
  workOrderOpenDateTime: string
}

declare const cityssm: CityssmGlobal
declare const bulmaJS: BulmaJS
declare const flatpickr: typeof FlatPickr
declare const Sortable: {
  create: (
    element: HTMLElement,
    options: {
      handle: string
      animation: number
      onEnd: () => void
    }
  ) => void
}
;(() => {
  const workOrderFormElement = document.querySelector(
    '#form--workOrder'
  ) as HTMLFormElement | null

  const workOrderId =
    workOrderFormElement === null
      ? ''
      : (
          workOrderFormElement.querySelector(
            '#workOrder--workOrderId'
          ) as HTMLInputElement
        ).value

  /*
   * Milestones functionality
   */

  const milestonesContainerElement = document.querySelector(
    '#container--milestones'
  ) as HTMLElement

  // eslint-disable-next-line @typescript-eslint/no-unnecessary-condition
  if (milestonesContainerElement === null) {
    return
  }

  function formatDateTime(dateTimeString: Date | string | null): string {
    if (dateTimeString === null) {
      return ''
    }
    const date = new Date(dateTimeString)
    return `${cityssm.dateToString(date)} ${cityssm.dateToTimeString(date)}`
  }

  function renderMilestones(milestones: WorkOrderMilestone[]): void {
    // Update milestones count (completed / total)
    const milestonesCountElement = document.querySelector('#milestonesCount')
    if (milestonesCountElement !== null) {
      const completedCount = milestones.filter(
        (m) => m.milestoneCompleteDateTime !== null
      ).length
      milestonesCountElement.textContent = `${completedCount} / ${milestones.length}`
    }

    if (milestones.length === 0) {
      milestonesContainerElement.innerHTML = /* html */ `
        <div class="message is-info">
          <p class="message-body">No milestones have been added yet.</p>
        </div>
      `
      return
    }

    const tableElement = document.createElement('table')
    tableElement.className = 'table is-fullwidth is-striped is-hoverable'

    // eslint-disable-next-line no-unsanitized/property
    tableElement.innerHTML = /* html */ `
      <thead>
        <tr>
          ${exports.isEdit ? '<th class="is-hidden-print" style="width: 30px;"></th>' : ''}
          <th>Title</th>
          <th class="is-hidden-touch">Assigned To</th>
          <th>Due Date</th>
          <th>Complete Date</th>
          ${exports.isEdit ? '<th class="is-hidden-print" style="width: 80px;"></th>' : ''}
        </tr>
      </thead>
      <tbody id="tbody--milestones"></tbody>
    `

    milestonesContainerElement.replaceChildren(tableElement)

    const tbodyElement = tableElement.querySelector(
      '#tbody--milestones'
    ) as HTMLTableSectionElement

    for (const milestone of milestones) {
      const trElement = document.createElement('tr')
      trElement.dataset.milestoneId = milestone.workOrderMilestoneId.toString()

      const isComplete = milestone.milestoneCompleteDateTime !== null

      const isOverdue =
        !isComplete &&
        milestone.milestoneDueDateTime !== null &&
        new Date(milestone.milestoneDueDateTime ?? '') < new Date()

      const canEditMilestone =
        exports.isEdit &&
        (exports.shiftLog.userCanManageWorkOrders ||
          milestone.recordCreate_userName === exports.shiftLog.userName)

      // eslint-disable-next-line no-unsanitized/property
      trElement.innerHTML = /* html */ `
        ${
          exports.isEdit
            ? /* html */ `
              <td class="is-hidden-print">
                <span class="icon drag-handle" style="cursor: grab;">
                  <i class="fa-solid fa-grip-vertical"></i>
                </span>
              </td>
            `
            : ''
        }
        <td>
          <div>
            ${isComplete ? '<span class="icon has-text-success"><i class="fa-solid fa-check-circle"></i></span> ' : ''}
            ${isOverdue ? '<span class="icon has-text-danger"><i class="fa-solid fa-exclamation-circle"></i></span> ' : ''}
            <strong>${cityssm.escapeHTML(milestone.milestoneTitle)}</strong>
            ${milestone.milestoneTypeDataListItem ? ` <span class="tag is-info is-light">${cityssm.escapeHTML(milestone.milestoneTypeDataListItem)}</span>` : ''}
          </div>
          ${
            milestone.milestoneDescription
              ? /* html */ `
                <div class="is-size-7 has-text-grey">
                  ${cityssm.escapeHTML(milestone.milestoneDescription.slice(0, 100))}${milestone.milestoneDescription.length > 100 ? '…' : ''}
                </div>
              `
              : ''
          }
        </td>
        <td class="is-hidden-touch">
          ${milestone.assignedToName ? cityssm.escapeHTML(milestone.assignedToName) : '<span class="has-text-grey">(Not Assigned)</span>'}
        </td>
        <td>
          ${milestone.milestoneDueDateTime ? formatDateTime(milestone.milestoneDueDateTime) : '<span class="has-text-grey">-</span>'}
        </td>
        <td>
          ${
            milestone.milestoneCompleteDateTime
              ? formatDateTime(milestone.milestoneCompleteDateTime)
              : canEditMilestone
                ? /* html */ `
                  <button class="button is-small is-success is-light complete-milestone" type="button" title="Complete Milestone">
                    <span class="icon"><i class="fa-solid fa-check"></i></span>
                    <span>Mark as Complete</span>
                  </button>
                `
                : '<span class="has-text-grey">-</span>'
          }
        </td>
        ${
          exports.isEdit
            ? /* html */ `
              <td class="is-hidden-print">
                ${
                  canEditMilestone
                    ? /* html */ `
                      <div class="buttons are-small is-justify-content-flex-end">
                        <button class="button edit-milestone" type="button" title="Edit">
                          <span class="icon"><i class="fa-solid fa-edit"></i></span>
                        </button>
                        <button class="button is-danger is-light delete-milestone" type="button" title="Delete">
                          <span class="icon"><i class="fa-solid fa-trash"></i></span>
                        </button>
                      </div>
                    `
                    : ''
                }
              </td>
            `
            : ''
        }
      `

      // Add event listeners
      if (canEditMilestone) {
        trElement
          .querySelector('.edit-milestone')
          ?.addEventListener('click', () => {
            showEditMilestoneModal(milestone)
          })

        trElement
          .querySelector('.delete-milestone')
          ?.addEventListener('click', () => {
            deleteMilestone(milestone.workOrderMilestoneId)
          })

        trElement
          .querySelector('.complete-milestone')
          ?.addEventListener('click', () => {
            completeMilestone(milestone.workOrderMilestoneId)
          })
      }

      tbodyElement.append(trElement)
    }

    // Initialize sortable for reordering
    if (exports.isEdit && exports.shiftLog.userCanUpdateWorkOrders) {
      Sortable.create(tbodyElement, {
        handle: '.drag-handle',
        animation: 150,
        onEnd: () => {
          saveMilestoneOrder()
        }
      })
    }
  }

  function saveMilestoneOrder(): void {
    const tbodyElement = document.querySelector(
      '#tbody--milestones'
    ) as HTMLTableSectionElement | null
    if (tbodyElement === null) return

    const rows = tbodyElement.querySelectorAll('tr')
    const milestoneOrders: Array<{
      workOrderMilestoneId: string
      orderNumber: number
    }> = []

    for (const [index, row] of rows.entries()) {
      milestoneOrders.push({
        workOrderMilestoneId: row.dataset.milestoneId ?? '',
        orderNumber: index + 1
      })
    }

    cityssm.postJSON(
      `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/doUpdateWorkOrderMilestoneOrder`,
      { milestoneOrders },
      (rawResponseJSON) => {
        const responseJSON =
          rawResponseJSON as DoUpdateWorkOrderMilestoneOrderResponse
        if (!responseJSON.success) {
          bulmaJS.alert({
            contextualColorName: 'danger',
            message: 'Failed to save milestone order.'
          })
        }
      }
    )
  }

  const workOrderOpenDate = exports.workOrderOpenDateTime
    ? new Date(exports.workOrderOpenDateTime)
    : undefined

  const dateTimePickerOptions = {
    allowInput: true,
    enableTime: true,
    nextArrow: '<i class="fa-solid fa-chevron-right"></i>',
    prevArrow: '<i class="fa-solid fa-chevron-left"></i>',
    minuteIncrement: 1,
    minDate: workOrderOpenDate
  } satisfies Partial<FlatPickr.Options.Options>

  function populateAssignedToSelect(selectElement: HTMLSelectElement): void {
    for (const option of exports.assignedToOptions) {
      const optionElement = document.createElement('option')
      optionElement.value = option.assignedToId.toString()
      optionElement.textContent = option.assignedToName
      selectElement.append(optionElement)
    }
  }

  function populateMilestoneTypeSelect(
    selectElement: HTMLSelectElement,
    milestone?: WorkOrderMilestone
  ): void {
    for (const milestoneType of exports.workOrderMilestoneTypes) {
      const optionElement = document.createElement('option')
      optionElement.value = milestoneType.dataListItemId.toString()
      optionElement.textContent = milestoneType.dataListItem
      selectElement.append(optionElement)
    }

    if (
      milestone?.milestoneTypeDataListItemId !== null &&
      milestone?.milestoneTypeDataListItemId !== undefined
    ) {
      const currentTypeId = milestone.milestoneTypeDataListItemId.toString()
      if (
        !exports.workOrderMilestoneTypes.some(
          (milestoneType) =>
            milestoneType.dataListItemId ===
            milestone.milestoneTypeDataListItemId
        )
      ) {
        const currentOption = document.createElement('option')
        currentOption.value = currentTypeId
        currentOption.textContent =
          milestone.milestoneTypeDataListItem ?? '(Unavailable Type)'
        selectElement.append(currentOption)
      }
      selectElement.value = currentTypeId
    }
  }

  function showAddMilestoneModal(): void {
    let closeModalFunction: () => void

    function doAddMilestone(submitEvent: Event): void {
      submitEvent.preventDefault()
      const formElement = submitEvent.currentTarget as HTMLFormElement

      cityssm.postJSON(
        `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/doCreateWorkOrderMilestone`,
        formElement,
        (rawResponseJSON) => {
          const responseJSON =
            rawResponseJSON as DoCreateWorkOrderMilestoneResponse
          if (responseJSON.success) {
            closeModalFunction()
            loadMilestones()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              message: 'Failed to add milestone.'
            })
          }
        }
      )
    }

    cityssm.openHtmlModal('workOrders-addMilestone', {
      onshow(modalElement) {
        exports.shiftLog.setUnsavedChanges('modal')
        ;(
          modalElement.querySelector(
            '#addWorkOrderMilestone--workOrderId'
          ) as HTMLInputElement
        ).value = workOrderId

        populateMilestoneTypeSelect(
          modalElement.querySelector(
            '#addWorkOrderMilestone--milestoneTypeDataListItemId'
          ) as HTMLSelectElement
        )

        // Populate Assigned To select
        const assignedToSelect = modalElement.querySelector(
          '#addWorkOrderMilestone--assignedToId'
        ) as HTMLSelectElement
        populateAssignedToSelect(assignedToSelect)

        // Set the default value to the work order's "assigned to" value
        if (exports.workOrderAssignedToId !== null) {
          assignedToSelect.value = exports.workOrderAssignedToId.toString()
        }

        // Initialize flatpickr on date fields
        flatpickr(
          modalElement.querySelector(
            '#addWorkOrderMilestone--milestoneDueDateTimeString'
          ) as HTMLInputElement,
          dateTimePickerOptions
        )

        const completeDatePicker = flatpickr(
          modalElement.querySelector(
            '#addWorkOrderMilestone--milestoneCompleteDateTimeString'
          ) as HTMLInputElement,
          {
            ...dateTimePickerOptions,
            maxDate: new Date()
          }
        )

        // Add "Now" button handler for complete date
        modalElement
          .querySelector('#addWorkOrderMilestone--setCompleteTimeNow')
          ?.addEventListener('click', () => {
            const now = new Date()
            completeDatePicker.set('maxDate', now)
            completeDatePicker.setDate(now, true)
          })
      },
      onshown(modalElement, _closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        closeModalFunction = _closeModalFunction
        modalElement
          .querySelector('form')
          ?.addEventListener('submit', doAddMilestone)
        ;(
          modalElement.querySelector(
            '#addWorkOrderMilestone--milestoneTitle'
          ) as HTMLInputElement
        ).focus()
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
        exports.shiftLog.clearUnsavedChanges('modal')
      }
    })
  }

  function showEditMilestoneModal(milestone: WorkOrderMilestone): void {
    let closeModalFunction: () => void

    function doUpdateMilestone(submitEvent: Event): void {
      submitEvent.preventDefault()
      const formElement = submitEvent.currentTarget as HTMLFormElement

      cityssm.postJSON(
        `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/doUpdateWorkOrderMilestone`,
        formElement,
        (rawResponseJSON) => {
          const responseJSON =
            rawResponseJSON as DoUpdateWorkOrderMilestoneResponse
          if (responseJSON.success) {
            closeModalFunction()
            loadMilestones()
          } else {
            bulmaJS.alert({
              contextualColorName: 'danger',
              message: 'Failed to update milestone.'
            })
          }
        }
      )
    }

    cityssm.openHtmlModal('workOrders-editMilestone', {
      onshow(modalElement) {
        exports.shiftLog.setUnsavedChanges('modal')
        ;(
          modalElement.querySelector(
            '#editWorkOrderMilestone--workOrderMilestoneId'
          ) as HTMLInputElement
        ).value = milestone.workOrderMilestoneId.toString()
        ;(
          modalElement.querySelector(
            '#editWorkOrderMilestone--milestoneTitle'
          ) as HTMLInputElement
        ).value = milestone.milestoneTitle
        ;(
          modalElement.querySelector(
            '#editWorkOrderMilestone--milestoneDescription'
          ) as HTMLTextAreaElement
        ).value = milestone.milestoneDescription

        populateMilestoneTypeSelect(
          modalElement.querySelector(
            '#editWorkOrderMilestone--milestoneTypeDataListItemId'
          ) as HTMLSelectElement,
          milestone
        )

        // Initialize flatpickr on date fields
        const dueDateInput = modalElement.querySelector(
          '#editWorkOrderMilestone--milestoneDueDateTimeString'
        ) as HTMLInputElement

        flatpickr(dueDateInput, {
          ...dateTimePickerOptions,

          defaultDate: milestone.milestoneDueDateTime
            ? new Date(milestone.milestoneDueDateTime)
            : undefined
        })

        const completeDateInput = modalElement.querySelector(
          '#editWorkOrderMilestone--milestoneCompleteDateTimeString'
        ) as HTMLInputElement

        const completeDatePicker = flatpickr(completeDateInput, {
          ...dateTimePickerOptions,

          defaultDate: milestone.milestoneCompleteDateTime
            ? new Date(milestone.milestoneCompleteDateTime)
            : undefined,
          maxDate: new Date()
        })

        // Add "Now" button handler for complete date
        modalElement
          .querySelector('#editWorkOrderMilestone--setCompleteTimeNow')
          ?.addEventListener('click', () => {
            const now = new Date()
            completeDatePicker.set('maxDate', now)
            completeDatePicker.setDate(now, true)
          })

        // Populate Assigned To select
        const assignedToSelect = modalElement.querySelector(
          '#editWorkOrderMilestone--assignedToId'
        ) as HTMLSelectElement

        populateAssignedToSelect(assignedToSelect)

        // Set the selected option if there is one
        if (milestone.assignedToId !== null) {
          assignedToSelect.value = milestone.assignedToId?.toString() ?? ''
        }
        // If no assignedTo is set, leave it as "(Not Assigned)" - don't default to work order's value
      },
      onshown(modalElement, _closeModalFunction) {
        bulmaJS.toggleHtmlClipped()
        closeModalFunction = _closeModalFunction
        modalElement
          .querySelector('form')
          ?.addEventListener('submit', doUpdateMilestone)
      },

      onremoved() {
        bulmaJS.toggleHtmlClipped()
        exports.shiftLog.clearUnsavedChanges('modal')
      }
    })
  }

  function completeMilestone(workOrderMilestoneId: number): void {
    bulmaJS.confirm({
      contextualColorName: 'success',
      title: 'Complete Milestone',

      message: 'Are you sure you want to complete this milestone?',
      okButton: {
        text: 'Complete Milestone',

        callbackFunction: () => {
          // First, get the current milestone data
          cityssm.postJSON(
            `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/${workOrderId}/doGetWorkOrderMilestones`,
            {},
            (rawMilestonesResponseJSON) => {
              const milestonesResponseJSON =
                rawMilestonesResponseJSON as DoGetWorkOrderMilestonesResponse

              const milestone = milestonesResponseJSON.milestones.find(
                (m) => m.workOrderMilestoneId === workOrderMilestoneId
              )

              if (!milestone) {
                bulmaJS.alert({
                  contextualColorName: 'danger',
                  message: 'Failed to find milestone.'
                })
                return
              }

              const now = new Date()
              const completeDateTimeString = `${cityssm.dateToString(now)}T${cityssm.dateToTimeString(now)}`

              cityssm.postJSON(
                `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/doUpdateWorkOrderMilestone`,
                {
                  workOrderMilestoneId,
                  milestoneTitle: milestone.milestoneTitle,
                  milestoneDescription: milestone.milestoneDescription,
                  milestoneDueDateTimeString: milestone.milestoneDueDateTime
                    ? typeof milestone.milestoneDueDateTime === 'string'
                      ? new Date(milestone.milestoneDueDateTime)
                          .toISOString()
                          .slice(0, 16)
                      : milestone.milestoneDueDateTime
                          .toISOString()
                          .slice(0, 16)
                    : '',
                  milestoneCompleteDateTimeString: completeDateTimeString,
                  assignedToId: milestone.assignedToId ?? '',
                  milestoneTypeDataListItemId:
                    milestone.milestoneTypeDataListItemId ?? ''
                },
                (rawResponseJSON) => {
                  const responseJSON =
                    rawResponseJSON as DoUpdateWorkOrderMilestoneResponse
                  if (responseJSON.success) {
                    loadMilestones()
                  } else {
                    bulmaJS.alert({
                      contextualColorName: 'danger',
                      message: 'Failed to complete milestone.'
                    })
                  }
                }
              )
            }
          )
        }
      }
    })
  }

  function deleteMilestone(workOrderMilestoneId: number): void {
    bulmaJS.confirm({
      contextualColorName: 'danger',
      title: 'Delete Milestone',

      message: 'Are you sure you want to delete this milestone?',
      okButton: {
        text: 'Delete',

        callbackFunction: () => {
          cityssm.postJSON(
            `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/doDeleteWorkOrderMilestone`,
            {
              workOrderMilestoneId
            },
            (rawResponseJSON) => {
              const responseJSON =
                rawResponseJSON as DoDeleteWorkOrderMilestoneResponse
              if (responseJSON.success) {
                loadMilestones()
              } else {
                bulmaJS.alert({
                  contextualColorName: 'danger',
                  message: 'Failed to delete milestone.'
                })
              }
            }
          )
        }
      }
    })
  }

  function loadMilestones(): void {
    cityssm.postJSON(
      `${exports.shiftLog.urlPrefix}/${exports.shiftLog.workOrdersRouter}/${workOrderId}/doGetWorkOrderMilestones`,
      {},
      (rawResponseJSON) => {
        const responseJSON = rawResponseJSON as DoGetWorkOrderMilestonesResponse
        renderMilestones(responseJSON.milestones)
      }
    )
  }

  // Add milestone button
  document
    .querySelector('#button--addMilestone')
    ?.addEventListener('click', () => {
      showAddMilestoneModal()
    })

  // Load milestones initially
  loadMilestones()
})()
