import type { Config } from '../../types/config.types.js'

import { config as baseConfig } from './partialConfig.js'

export const config: Config = { ...baseConfig }

config.application.applicationName = 'By-law Enforcement'
config.application.backgroundImage = 'background-bylawEnforcement.jpg'
config.application.instance = 'bylaw'

config.shifts = {
  isEnabled: true,

  router: 'workday',

  sectionName: 'Inspector Workday',
  sectionNameSingular: 'Inspector Workday',

  iconClass: 'fa-calendar-day'
}

config.workOrders = {
  isEnabled: true,

  router: 'complaints',

  sectionName: 'Building Complaints',
  sectionNameSingular: 'Building Complaint',

  iconClass: 'fa-circle-exclamation'
}

config.timesheets = {
  isEnabled: false
}

export default config
