IF col_length('ShiftLog.WorkOrderTypeMilestones', 'milestoneTypeDataListItemId') IS NULL
BEGIN
  ALTER TABLE ShiftLog.WorkOrderTypeMilestones
  ADD milestoneTypeDataListItemId INT

  ALTER TABLE ShiftLog.WorkOrderTypeMilestones
  ADD CONSTRAINT FK_WorkOrderTypeMilestones_MilestoneTypeDataListItem
  FOREIGN KEY (milestoneTypeDataListItemId)
  REFERENCES ShiftLog.DataListItems (dataListItemId)
END
GO

IF col_length('ShiftLog.WorkOrderMilestones', 'milestoneTypeDataListItemId') IS NULL
BEGIN
  ALTER TABLE ShiftLog.WorkOrderMilestones
  ADD milestoneTypeDataListItemId INT

  ALTER TABLE ShiftLog.WorkOrderMilestones
  ADD CONSTRAINT FK_WorkOrderMilestones_MilestoneTypeDataListItem
  FOREIGN KEY (milestoneTypeDataListItemId)
  REFERENCES ShiftLog.DataListItems (dataListItemId)
END
GO
