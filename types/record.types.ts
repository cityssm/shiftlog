/* eslint-disable unicorn/no-null */
/* eslint-disable max-lines */

import type { SettingKey } from './setting.types.js'
import type { UserSettingKey } from './user.types.js'

export type BaseRecord = {
  recordCreate_dateTime?: Date
  recordCreate_userName?: string

  recordUpdate_dateTime?: Date
  recordUpdate_userName?: string

  recordDelete_dateTime?: Date | null
  recordDelete_userName?: string | null
}

export type SyncRecord = BaseRecord & {
  recordSync_isSynced: boolean
  recordSync_source?: string | null
  recordSync_dateTime?: Date | null
}

export type Setting = {
  settingKey: SettingKey

  previousSettingValue: string | null
  settingValue: string | null

  recordUpdate_timeMillis: number
}

export type DatabaseUser = BaseRecord & {
  userName: string

  emailAddress?: string | null
  employeeNumber?: string | null
  firstName?: string | null
  lastName?: string | null

  isActive: boolean

  shifts_canManage: boolean
  shifts_canUpdate: boolean
  shifts_canView: boolean

  workOrders_canManage: boolean
  workOrders_canUpdate: boolean
  workOrders_canView: boolean

  timesheets_canManage: boolean
  timesheets_canUpdate: boolean
  timesheets_canView: boolean

  isAdmin: boolean

  userSettings?: Partial<Record<UserSettingKey, string>>
}

export type ApiAuditLog = {
  auditLogId: number
  userName?: string | null
  apiKey?: string | null
  endpoint: string
  requestMethod: string
  isValidApiKey: boolean
  requestTime: Date
  ipAddress?: string | null
  userAgent?: string | null
  responseStatus?: number | null
  errorMessage?: string | null
}

export type UserGroup = BaseRecord & {
  userGroupId: number
  userGroupName: string

  memberCount?: number
  members?: string[]
}

export type DataList = {
  dataListKey: string
  dataListName: string
  isSystemList: boolean
  items?: DataListItem[]
}

export type DataListItem = BaseRecord & {
  colorHex: string
  dataListItem: string
  dataListItemId: number
  dataListKey: string
  iconClass: string

  orderNumber: number

  userGroupId?: number | null
  userGroupName?: string
}

export type Equipment = SyncRecord & {
  equipmentNumber: string

  equipmentName: string
  equipmentDescription: string

  equipmentTypeDataListItem?: string
  equipmentTypeDataListItemId: number

  employeeListId?: number | null
  employeeListName?: string

  userGroupId?: number
  userGroupName?: string
}

export type AssignedTo = BaseRecord & {
  assignedToEmailAddress?: string
  assignedToId: number
  assignedToName: string
  orderNumber: number
  userGroupId?: number | null
  userGroupName?: string
}

export type Location = SyncRecord & {
  locationId: number

  latitude?: number | null
  longitude?: number | null

  address1: string
  address2: string
  cityProvince: string
}

export type Employee = SyncRecord & {
  employeeNumber: string
  firstName: string
  lastName: string

  userName?: string | null
  isSupervisor: boolean

  emailAddress?: string | null
  phoneNumber?: string | null
  phoneNumberAlternate?: string | null

  userGroupId?: number | null
}

export type Tag = BaseRecord & {
  tagName: string
  tagBackgroundColor: string
  tagTextColor: string
}

export type TagAlias = BaseRecord & {
  tagNameAlias: string
  tagName: string
}

export type NoteType = BaseRecord & {
  noteTypeId: number
  noteType: string
  userGroupId?: number | null
  userGroupName?: string | null
  isAvailableWorkOrders: boolean
  isAvailableShifts: boolean
  isAvailableTimesheets: boolean
}

export type NoteTypeField = BaseRecord & {
  noteTypeFieldId: number
  noteTypeId: number
  fieldLabel: string
  fieldInputType: 'date' | 'number' | 'select' | 'text' | 'textbox'
  fieldUnitPrefix: string
  fieldUnitSuffix: string
  fieldHelpText: string
  dataListKey?: string | null
  fieldValueMin?: number | null
  fieldValueMax?: number | null
  fieldValueRequired: boolean
  hasDividerAbove: boolean
  orderNumber: number
}

export type Crew = BaseRecord & {
  crewId: number
  crewName: string
  userGroupId?: number | null
  userGroupName?: string | null

  memberCount?: number
}

export type CrewMember = {
  crewId: number
  employeeNumber: string
  firstName?: string
  lastName?: string
}

export type CrewEquipment = {
  crewId: number
  equipmentNumber: string
  equipmentName?: string

  employeeNumber?: string | null
  employeeFirstName?: string
  employeeLastName?: string

  employeeListId?: number | null
  employeeListName?: string
}

export type EmployeeList = BaseRecord & {
  employeeListId: number
  employeeListName: string
  userGroupId?: number | null
  userGroupName?: string

  memberCount?: number
}

export type EmployeeListMember = {
  employeeListId: number
  employeeNumber: string
  firstName?: string
  lastName?: string
  seniorityDate?: Date | string | null
  seniorityOrderNumber: number
}

// Shifts

export type Shift = BaseRecord & {
  shiftId: number

  shiftDate: Date | string

  shiftTimeDataListItem?: string
  shiftTimeDataListItemId: number

  shiftTypeDataListItem?: string
  shiftTypeDataListItemId: number

  supervisorEmployeeNumber: string
  supervisorFirstName?: string
  supervisorLastName?: string
  supervisorUserName?: string | null

  shiftDescription: string

  recordLock_dateTime?: Date | null

  // Counts for search results
  crewsCount?: number
  employeesCount?: number
  equipmentCount?: number
  notesCount?: number
  timesheetsCount?: number
  workOrdersCount?: number
}

export type ShiftCrew = {
  shiftId: number

  crewId: number
  crewName?: string
  shiftCrewNote: string
  userGroupId?: number | null
}

export type ShiftEmployee = {
  shiftId: number

  employeeNumber: string
  firstName?: string
  lastName?: string

  crewId?: number | null
  crewName?: string
  shiftEmployeeNote: string
  userGroupId?: number | null
}

export type ShiftEquipment = {
  shiftId: number

  equipmentNumber: string
  equipmentName?: string

  employeeNumber: string | null

  employeeFirstName?: string | null
  employeeLastName?: string | null

  shiftEquipmentNote: string
  userGroupId?: number | null
}

// Timesheets

export type Timesheet = BaseRecord & {
  timesheetId: number

  supervisorEmployeeNumber: string
  supervisorFirstName?: string
  supervisorLastName?: string
  supervisorUserName?: string | null

  timesheetTypeDataListItemId: number
  timesheetTypeDataListItem?: string

  timesheetTitle: string
  timesheetNote: string

  timesheetDate: Date | string

  shiftId?: number | null
  shiftDescription?: string

  recordSubmitted_dateTime?: Date | null
  recordSubmitted_userName?: string | null

  employeesEntered_dateTime?: Date | null
  employeesEntered_userName?: string | null

  equipmentEntered_dateTime?: Date | null
  equipmentEntered_userName?: string | null
}

export type TimesheetColumn = {
  timesheetColumnId: number
  timesheetId: number
  columnTitle: string

  workOrderNumber?: string | null
  costCenterA?: string | null
  costCenterB?: string | null

  orderNumber: number
}

export type TimesheetRow = {
  timesheetRowId: number
  timesheetId: number
  rowTitle: string

  employeeNumber?: string | null
  employeeFirstName?: string
  employeeLastName?: string

  equipmentNumber?: string | null
  equipmentName?: string

  jobClassificationDataListItemId?: number | null
  jobClassificationDataListItem?: string

  timeCodeDataListItemId?: number | null
  timeCodeDataListItem?: string

  userGroupId?: number | null
}

export type TimesheetCell = {
  timesheetColumnId: number
  timesheetRowId: number

  recordHours: number

  mappedPositionCode?: string | null
  mappedPayCode?: string | null
  mappedTimeCode?: string | null
  mappingConfidence: number
}

// Work Order Types

export type WorkOrderTypeDefaultMilestone = {
  dueDays?: number | null
  milestoneDescription: string
  milestoneTitle: string
  milestoneTypeDataListItem?: string | null
  milestoneTypeDataListItemId?: number | null
  orderNumber: number
  workOrderTypeId: number
}

export type WorkOrderType = BaseRecord & {
  defaultMilestones?: WorkOrderTypeDefaultMilestone[]
  dueDays?: number | null
  moreInfoFormNames?: string[]
  orderNumber: number
  userGroupId?: number | null
  userGroupName?: string
  workOrderNumberPrefix: string
  workOrderType: string
  workOrderTypeId: number
}

// Work Orders

export type WorkOrder = BaseRecord & {
  workOrderId: number

  workOrderNumber: string
  workOrderNumberOverride?: string | null
  workOrderNumberPrefix: string
  workOrderNumberYear: number
  workOrderNumberSequence: number

  workOrderTypeId: number
  workOrderType?: string

  workOrderStatusDataListItemId?: number | null
  workOrderStatusDataListItem?: string | null

  workOrderPriorityDataListItemId?: number | null
  workOrderPriorityDataListItem?: string | null

  workOrderDetails: string
  workOrderTitle: string

  workOrderOpenDateTime: Date | string

  workOrderDueDateTime?: Date | string | null
  workOrderCloseDateTime?: Date | string | null

  requestorName: string
  requestorContactInfo: string
  requestorIsSubscribed: boolean
  workOrderIsMuted: boolean

  locationLatitude?: number | null
  locationLongitude?: number | null

  locationAddress1: string
  locationAddress2: string
  locationCityProvince: string

  assignedToId?: number | null
  assignedToName?: string
  assignedToEmailAddress?: string
  assignedToUserName?: string | null

  moreInfoFormDataJson?: string
  moreInfoFormData?: Record<string, unknown>

  userGroupId?: number | null
  userGroupName?: string

  milestonesCompletedCount?: number
  milestonesCount?: number
  overdueMilestonesCount?: number

  attachmentsCount?: number

  thumbnailAttachmentId?: number | null
  thumbnailAccessKey?: string | null

  notesCount?: number

  equipmentCount?: number

  costsCount?: number
  costsTotal?: number

  tags?: WorkOrderTag[]

  isUpdated?: boolean
  lastUpdate_dateTime?: Date | string
  lastUpdate_userName?: string
}

export type WorkOrderTag = {
  workOrderId: number

  tagName: string

  tagBackgroundColor?: string
  tagTextColor?: string
}

export type WorkOrderSubscriber = {
  workOrderId: number
  subscriberSequence: number
  subscriberEmailAddress: string

  firstName?: string | null
  lastName?: string | null
  phoneNumber?: string | null
  phoneNumberAlternate?: string | null
}

export type WorkOrderMilestone = BaseRecord & {
  workOrderMilestoneId: number
  workOrderId: number

  milestoneTitle: string
  milestoneDescription: string
  milestoneTypeDataListItem?: string | null
  milestoneTypeDataListItemId?: number | null

  milestoneDueDateTime?: Date | string | null
  milestoneCompleteDateTime?: Date | string | null

  assignedToId?: number | null
  assignedToName?: string

  orderNumber: number
}

export type WorkOrderCost = BaseRecord & {
  workOrderCostId: number
  workOrderId: number

  costAmount: number
  costDescription: string
}

export type WorkOrderEquipment = BaseRecord & {
  workOrderId: number

  equipmentNumber: string
  equipmentName?: string
  equipmentDescription?: string

  equipmentTypeDataListItem?: string
  equipmentTypeColorHex?: string
  equipmentTypeIconClass?: string

  workOrderEquipmentNote: string
  userGroupId?: number | null
}

export type WorkOrderAttachment = BaseRecord & {
  workOrderAttachmentId: number
  workOrderId: number

  accessKey: string

  attachmentFileName: string
  attachmentFileType: string
  attachmentFileSizeInBytes: number

  attachmentDescription: string

  isWorkOrderThumbnail: boolean

  fileSystemPath: string
  fileChecksum: string

  ignoredAttachmentNoteText?: string | null

  recordCreate_dateTime: Date
  recordCreate_userName: string
  recordUpdate_dateTime: Date
  recordUpdate_userName: string
}

export type IgnoredAttachmentChecksum = BaseRecord & {
  fileChecksum: string
  noteText: string
}

// Ad Hoc Tasks

export type AdhocTask = BaseRecord & {
  adhocTaskId: number

  adhocTaskTypeDataListItemId: number
  adhocTaskTypeDataListItem?: string

  taskDescription: string

  locationAddress1: string
  locationAddress2: string
  locationCityProvince: string
  locationLatitude?: number | null
  locationLongitude?: number | null

  fromLocationAddress1: string
  fromLocationAddress2: string
  fromLocationCityProvince: string
  fromLocationLatitude?: number | null
  fromLocationLongitude?: number | null

  toLocationAddress1: string
  toLocationAddress2: string
  toLocationCityProvince: string
  toLocationLatitude?: number | null
  toLocationLongitude?: number | null

  taskDueDateTime?: Date | string | null
  taskCompleteDateTime?: Date | string | null

  // For shift association
  shiftAdhocTaskNote?: string
  shiftsCount?: number
}

// Notification Configuration

export type NotificationConfiguration = BaseRecord & {
  notificationConfigurationId: number
  notificationQueue: string
  notificationType: string
  notificationTypeFormJson: string
  assignedToId?: number | null
  assignedToName?: string
  isActive: boolean
}
