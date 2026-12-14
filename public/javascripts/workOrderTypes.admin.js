(() => {
    const shiftLog = exports.shiftLog;
    let workOrderTypes = exports.workOrderTypes;
    const tbodyElement = document.querySelector('#tbody--workOrderTypes');
    function renderWorkOrderTypes() {
        if (workOrderTypes.length === 0) {
            tbodyElement.innerHTML = `<tr id="tr--noWorkOrderTypes">
        <td colspan="5" class="has-text-centered has-text-grey">
          No ${cityssm.escapeHTML(shiftLog.workOrdersSectionName.toLowerCase())} types found.
          Click "Add ${cityssm.escapeHTML(shiftLog.workOrdersSectionNameSingular)} Type" to create one.
        </td>
      </tr>`;
            return;
        }
        tbodyElement.innerHTML = '';
        for (const workOrderType of workOrderTypes) {
            const userGroupDisplay = (workOrderType.userGroupName ?? '') === ''
                ? '<span class="has-text-grey-light">-</span>'
                : `<span class="tag is-info">${cityssm.escapeHTML(workOrderType.userGroupName ?? '')}</span>`;
            const rowElement = document.createElement('tr');
            rowElement.dataset.workOrderTypeId =
                workOrderType.workOrderTypeId.toString();
            rowElement.innerHTML = `
        <td class="has-text-centered">
          <span class="icon is-small has-text-grey handle" style="cursor: move;">
            <i class="fa-solid fa-grip-vertical"></i>
          </span>
        </td>
        <td>
          <span class="work-order-type-name">
            ${cityssm.escapeHTML(workOrderType.workOrderType)}
          </span>
        </td>
        <td>
          <span class="work-order-number-prefix">
            ${cityssm.escapeHTML(workOrderType.workOrderNumberPrefix)}
          </span>
        </td>
        <td>
          ${userGroupDisplay}
        </td>
        <td class="has-text-right">
          <div class="buttons are-small is-right">
            <button
              class="button is-info button--editWorkOrderType"
              data-work-order-type-id="${workOrderType.workOrderTypeId}"
              data-work-order-type="${cityssm.escapeHTML(workOrderType.workOrderType)}"
              data-work-order-number-prefix="${cityssm.escapeHTML(workOrderType.workOrderNumberPrefix)}"
              data-user-group-id="${workOrderType.userGroupId ?? ''}"
              data-due-days="${workOrderType.dueDays ?? ''}"
              type="button"
            >
              <span class="icon">
                <i class="fa-solid fa-pencil"></i>
              </span>
              <span>Edit</span>
            </button>
            <button
              class="button is-danger button--deleteWorkOrderType"
              data-work-order-type-id="${workOrderType.workOrderTypeId}"
              data-work-order-type="${cityssm.escapeHTML(workOrderType.workOrderType)}"
              type="button"
            >
              <span class="icon">
                <i class="fa-solid fa-trash"></i>
              </span>
              <span>Delete</span>
            </button>
          </div>
        </td>
      `;
            tbodyElement.append(rowElement);
        }
        attachEventListeners();
        initializeSortable();
    }
    function addWorkOrderType() {
        let closeModalFunction;
        function doAddWorkOrderType(submitEvent) {
            submitEvent.preventDefault();
            const addForm = submitEvent.currentTarget;
            cityssm.postJSON(`${shiftLog.urlPrefix}/admin/doAddWorkOrderType`, addForm, (rawResponseJSON) => {
                const responseJSON = rawResponseJSON;
                if (responseJSON.success) {
                    closeModalFunction();
                    workOrderTypes = responseJSON.workOrderTypes;
                    renderWorkOrderTypes();
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: `The ${cityssm.escapeHTML(shiftLog.workOrdersSectionNameSingular.toLowerCase())} type has been successfully added.`,
                        title: `${cityssm.escapeHTML(shiftLog.workOrdersSectionNameSingular)} Type Added`
                    });
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        title: `Error Adding ${cityssm.escapeHTML(shiftLog.workOrdersSectionNameSingular)} Type`,
                        message: 'An error occurred. Please try again.'
                    });
                }
            });
        }
        cityssm.openHtmlModal('adminWorkOrderTypes-add', {
            onshow(modalElement) {
                shiftLog.populateSectionAliases(modalElement);
                const userGroupSelect = modalElement.querySelector('#addWorkOrderType--userGroupId');
                for (const userGroup of exports.userGroups) {
                    const option = document.createElement('option');
                    option.value = userGroup.userGroupId.toString();
                    option.textContent = userGroup.userGroupName;
                    userGroupSelect.append(option);
                }
            },
            onshown(modalElement, _closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                closeModalFunction = _closeModalFunction;
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doAddWorkOrderType);
                modalElement.querySelector('#addWorkOrderType--workOrderType').focus();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function editWorkOrderType(clickEvent) {
        const buttonElement = clickEvent.currentTarget;
        const workOrderTypeId = buttonElement.dataset.workOrderTypeId;
        const currentWorkOrderType = buttonElement.dataset.workOrderType;
        const currentWorkOrderNumberPrefix = buttonElement.dataset.workOrderNumberPrefix;
        const currentDueDays = buttonElement.dataset.dueDays;
        const currentUserGroupId = buttonElement.dataset.userGroupId;
        if (workOrderTypeId === undefined ||
            currentWorkOrderType === undefined ||
            currentWorkOrderNumberPrefix === undefined) {
            return;
        }
        const workOrderTypeData = workOrderTypes.find((wot) => wot.workOrderTypeId === Number.parseInt(workOrderTypeId, 10));
        const currentMoreInfoFormNames = workOrderTypeData?.moreInfoFormNames ?? [];
        let closeModalFunction;
        function doUpdateWorkOrderType(submitEvent) {
            submitEvent.preventDefault();
            const editForm = submitEvent.currentTarget;
            const modalElement = editForm.closest('.modal');
            const milestoneItems = modalElement.querySelectorAll('.milestone-item');
            const milestones = [];
            for (const [index, item] of milestoneItems.entries()) {
                const titleInput = item.querySelector('.milestone-title');
                const descriptionInput = item.querySelector('.milestone-description');
                const dueDaysInput = item.querySelector('.milestone-due-days');
                const milestoneTypeSelect = item.querySelector('.milestone-type');
                const title = titleInput.value.trim();
                if (title !== '') {
                    const dueDaysValue = dueDaysInput.value.trim();
                    milestones.push({
                        milestoneTitle: title,
                        milestoneDescription: descriptionInput.value.trim(),
                        milestoneTypeDataListItemId: milestoneTypeSelect.value === ''
                            ? null
                            : Number.parseInt(milestoneTypeSelect.value, 10),
                        dueDays: dueDaysValue === '' ? null : Number.parseInt(dueDaysValue, 10),
                        orderNumber: index
                    });
                }
            }
            const existingMilestonesInput = editForm.querySelector('input[name="defaultMilestones"]');
            if (existingMilestonesInput !== null) {
                existingMilestonesInput.remove();
            }
            const milestonesInput = document.createElement('input');
            milestonesInput.type = 'hidden';
            milestonesInput.name = 'defaultMilestones';
            milestonesInput.value = JSON.stringify(milestones);
            editForm.append(milestonesInput);
            cityssm.postJSON(`${shiftLog.urlPrefix}/admin/doUpdateWorkOrderType`, editForm, (rawResponseJSON) => {
                const responseJSON = rawResponseJSON;
                if (responseJSON.success) {
                    closeModalFunction();
                    workOrderTypes = responseJSON.workOrderTypes;
                    renderWorkOrderTypes();
                    bulmaJS.alert({
                        contextualColorName: 'success',
                        message: `The ${shiftLog.workOrdersSectionNameSingular.toLowerCase()} type has been successfully updated.`,
                        title: `${shiftLog.workOrdersSectionNameSingular} Type Updated`
                    });
                }
                else {
                    bulmaJS.alert({
                        contextualColorName: 'danger',
                        message: 'An error occurred. Please try again.',
                        title: `Error Updating ${shiftLog.workOrdersSectionNameSingular} Type`
                    });
                }
            });
        }
        cityssm.openHtmlModal('adminWorkOrderTypes-edit', {
            onshow(modalElement) {
                shiftLog.populateSectionAliases(modalElement);
                modalElement.querySelector('#editWorkOrderType--workOrderTypeId').value = workOrderTypeId;
                modalElement.querySelector('#editWorkOrderType--workOrderType').value = currentWorkOrderType;
                modalElement.querySelector('#editWorkOrderType--workOrderNumberPrefix').value = currentWorkOrderNumberPrefix;
                modalElement.querySelector('#editWorkOrderType--dueDays').value = currentDueDays ?? '';
                const userGroupSelect = modalElement.querySelector('#editWorkOrderType--userGroupId');
                for (const userGroup of exports.userGroups) {
                    const option = document.createElement('option');
                    option.value = userGroup.userGroupId.toString();
                    option.textContent = userGroup.userGroupName;
                    if (currentUserGroupId !== undefined &&
                        currentUserGroupId !== '' &&
                        Number.parseInt(currentUserGroupId, 10) === userGroup.userGroupId) {
                        option.selected = true;
                    }
                    userGroupSelect.append(option);
                }
                const moreInfoFormsContainer = modalElement.querySelector('#editWorkOrderType--moreInfoForms');
                const availableForms = exports.availableWorkOrderMoreInfoForms;
                const formKeys = Object.keys(availableForms);
                if (formKeys.length === 0) {
                    moreInfoFormsContainer.innerHTML =
                        '<span class="has-text-grey">No additional forms available.</span>';
                }
                else {
                    let formsHtml = '';
                    for (const formKey of formKeys) {
                        const formLabel = availableForms[formKey].formName;
                        const isChecked = currentMoreInfoFormNames.includes(formKey);
                        formsHtml += `
              <label class="checkbox is-block mb-2">
                <input
                  name="moreInfoFormNames"
                  type="checkbox"
                  value="${cityssm.escapeHTML(formKey)}"
                  ${isChecked ? 'checked' : ''}
                />
                ${cityssm.escapeHTML(formLabel)}
              </label>
            `;
                    }
                    moreInfoFormsContainer.innerHTML = formsHtml;
                }
                const currentDefaultMilestones = workOrderTypeData?.defaultMilestones ?? [];
                const defaultMilestonesContainer = modalElement.querySelector('#editWorkOrderType--defaultMilestones');
                function renderDefaultMilestones() {
                    const milestones = defaultMilestonesContainer.querySelectorAll('.milestone-item');
                    if (milestones.length === 0) {
                        defaultMilestonesContainer.innerHTML =
                            '<p class="has-text-grey is-size-7 mb-2">No default milestones. Click "Add Milestone" to create one.</p>';
                    }
                }
                function addMilestoneItem(title = '', description = '', milestoneTypeDataListItemId = null, milestoneTypeDataListItem = undefined, dueDays = null, orderNumber = 0) {
                    const milestoneElement = document.createElement('div');
                    milestoneElement.className = 'milestone-item box p-3 mb-2';
                    milestoneElement.dataset.orderNumber = orderNumber.toString();
                    milestoneElement.innerHTML = `
            <div class="is-flex is-align-items-start">
              <span class="icon is-small has-text-grey milestone-handle mr-2" style="cursor: move;">
                <i class="fa-solid fa-grip-vertical"></i>
              </span>
              <div class="is-flex-grow-1">
                <div class="field mb-2">
                  <label class="label is-size-7">Milestone Title</label>
                  <div class="control">
                    <input
                      class="input is-small milestone-title"
                      type="text"
                      value="${cityssm.escapeHTML(title)}"
                      maxlength="100"
                      placeholder="e.g., Design Review, Approval, Completion"
                      required
                    />
                  </div>
                </div>
                <div class="field mb-2">
                  <label class="label is-size-7">Milestone Description (Optional)</label>
                  <div class="control">
                    <textarea
                      class="textarea is-small milestone-description"
                      placeholder="Description of this milestone..."
                      rows="2"
                    >${cityssm.escapeHTML(description)}</textarea>
                  </div>
                </div>
                <div class="field mb-2">
                  <label class="label is-size-7">Milestone Type (Optional)</label>
                  <div class="control">
                    <div class="select is-small is-fullwidth">
                      <select class="milestone-type">
                        <option value="">(Not Set)</option>
                      </select>
                    </div>
                  </div>
                </div>
                <div class="field mb-0">
                  <label class="label is-size-7">Days Until Due (Optional)</label>
                  <div class="control">
                    <input
                      class="input is-small milestone-due-days"
                      type="number"
                      value="${dueDays ?? ''}"
                      min="0"
                      step="1"
                      placeholder="Number of days"
                    />
                  </div>
                  <p class="help is-size-7">
                    If specified, the milestone due date will be automatically set this many days after the
                    ${shiftLog.workOrdersSectionNameSingular.toLowerCase()}
                    open date.
                  </p>
                </div>
              </div>
              <button
                class="button is-small is-danger ml-2 remove-milestone-button"
                type="button"
                title="Remove Milestone"
              >
                <span class="icon is-small">
                  <i class="fa-solid fa-times"></i>
                </span>
              </button>
            </div>
          `;
                    const milestoneTypeSelect = milestoneElement.querySelector('.milestone-type');
                    for (const milestoneType of exports.workOrderMilestoneTypes) {
                        const optionElement = document.createElement('option');
                        optionElement.value = milestoneType.dataListItemId.toString();
                        optionElement.textContent = milestoneType.dataListItem;
                        optionElement.selected =
                            milestoneType.dataListItemId === milestoneTypeDataListItemId;
                        milestoneTypeSelect.append(optionElement);
                    }
                    if (milestoneTypeDataListItemId !== null &&
                        milestoneTypeDataListItemId !== undefined &&
                        !exports.workOrderMilestoneTypes.some((milestoneType) => milestoneType.dataListItemId === milestoneTypeDataListItemId)) {
                        const unavailableOption = document.createElement('option');
                        unavailableOption.value = milestoneTypeDataListItemId.toString();
                        unavailableOption.textContent =
                            milestoneTypeDataListItem ?? '(Unavailable Type)';
                        unavailableOption.selected = true;
                        milestoneTypeSelect.append(unavailableOption);
                    }
                    milestoneElement
                        .querySelector('.remove-milestone-button')
                        ?.addEventListener('click', () => {
                        milestoneElement.remove();
                        renderDefaultMilestones();
                    });
                    defaultMilestonesContainer.append(milestoneElement);
                }
                defaultMilestonesContainer.innerHTML = '';
                for (const [index, milestone] of currentDefaultMilestones.entries()) {
                    addMilestoneItem(milestone.milestoneTitle, milestone.milestoneDescription, milestone.milestoneTypeDataListItemId, milestone.milestoneTypeDataListItem, milestone.dueDays, index);
                }
                renderDefaultMilestones();
                Sortable.create(defaultMilestonesContainer, {
                    animation: 150,
                    handle: '.milestone-handle',
                    onEnd() {
                        const items = defaultMilestonesContainer.querySelectorAll('.milestone-item');
                        for (const [index, item] of items.entries()) {
                            item.dataset.orderNumber = index.toString();
                        }
                    }
                });
                modalElement
                    .querySelector('#editWorkOrderType--addMilestoneButton')
                    ?.addEventListener('click', () => {
                    const currentCount = defaultMilestonesContainer.querySelectorAll('.milestone-item').length;
                    addMilestoneItem('', '', null, undefined, null, currentCount);
                    renderDefaultMilestones();
                });
            },
            onshown(modalElement, _closeModalFunction) {
                bulmaJS.toggleHtmlClipped();
                closeModalFunction = _closeModalFunction;
                modalElement
                    .querySelector('form')
                    ?.addEventListener('submit', doUpdateWorkOrderType);
                const typeInputElement = modalElement.querySelector('#editWorkOrderType--workOrderType');
                typeInputElement.focus();
                typeInputElement.select();
            },
            onremoved() {
                bulmaJS.toggleHtmlClipped();
            }
        });
    }
    function deleteWorkOrderType(clickEvent) {
        const buttonElement = clickEvent.currentTarget;
        const workOrderTypeId = buttonElement.dataset.workOrderTypeId;
        const workOrderType = buttonElement.dataset.workOrderType;
        if (workOrderTypeId === undefined || workOrderType === undefined) {
            return;
        }
        bulmaJS.confirm({
            contextualColorName: 'danger',
            message: `Are you sure you want to delete "${workOrderType}"? This action cannot be undone.`,
            okButton: {
                callbackFunction() {
                    cityssm.postJSON(`${shiftLog.urlPrefix}/admin/doDeleteWorkOrderType`, {
                        workOrderTypeId: Number.parseInt(workOrderTypeId, 10)
                    }, (rawResponseJSON) => {
                        const responseJSON = rawResponseJSON;
                        if (responseJSON.success) {
                            workOrderTypes = responseJSON.workOrderTypes;
                            renderWorkOrderTypes();
                            bulmaJS.alert({
                                contextualColorName: 'success',
                                message: `The ${shiftLog.workOrdersSectionNameSingular.toLowerCase()} type has been successfully deleted.`,
                                title: `${shiftLog.workOrdersSectionNameSingular} Type Deleted`
                            });
                        }
                        else {
                            bulmaJS.alert({
                                contextualColorName: 'danger',
                                message: responseJSON.errorMessage,
                                title: `Error Deleting ${shiftLog.workOrdersSectionNameSingular} Type`
                            });
                        }
                    });
                },
                text: `Delete ${shiftLog.workOrdersSectionNameSingular} Type`
            },
            title: `Delete ${shiftLog.workOrdersSectionNameSingular} Type`
        });
    }
    function attachEventListeners() {
        const editButtons = document.querySelectorAll('.button--editWorkOrderType');
        for (const button of editButtons) {
            button.addEventListener('click', editWorkOrderType);
        }
        const deleteButtons = document.querySelectorAll('.button--deleteWorkOrderType');
        for (const button of deleteButtons) {
            button.addEventListener('click', deleteWorkOrderType);
        }
    }
    function initializeSortable() {
        if (workOrderTypes.length > 0) {
            Sortable.create(tbodyElement, {
                animation: 150,
                handle: '.handle',
                onEnd() {
                    const rows = tbodyElement.querySelectorAll('tr[data-work-order-type-id]');
                    const workOrderTypeIds = [];
                    for (const row of rows) {
                        const id = row.dataset.workOrderTypeId;
                        if (id !== undefined) {
                            workOrderTypeIds.push(Number.parseInt(id, 10));
                        }
                    }
                    cityssm.postJSON(`${shiftLog.urlPrefix}/admin/doReorderWorkOrderTypes`, {
                        workOrderTypeIds
                    }, (rawResponseJSON) => {
                        const responseJSON = rawResponseJSON;
                        if (!responseJSON.success) {
                            bulmaJS.alert({
                                contextualColorName: 'danger',
                                message: 'Please refresh the page and try again.',
                                title: `Error Reordering ${shiftLog.workOrdersSectionNameSingular} Types`
                            });
                        }
                    });
                }
            });
        }
    }
    document
        .querySelector('#button--addWorkOrderType')
        ?.addEventListener('click', addWorkOrderType);
    attachEventListeners();
    initializeSortable();
})();
