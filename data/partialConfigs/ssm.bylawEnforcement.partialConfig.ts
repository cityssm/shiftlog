import type { Config } from '../../types/config.types.js'

import { config as baseConfig } from './bylawEnforcement.partialConfig.js'

export const config: Config = { ...baseConfig }

config.application.attachmentStoragePath = 'data/attachments/bylaw'

config.reverseProxy = {
  trafficIsForwarded: true,
  urlPrefix: '/bylaw'
}

config.locations = {
  syncSource: 'arcgis',

  layerURL:
    'https://enterprise.ssmic.com/server/rest/services/SooMaps/SooMaps_GeneralLayers/MapServer/0',

  whereClause: "MUNICIPALITY = 'SSM'",

  mappings: {
    address1: (record: unknown): string | undefined => {
      const typedRecord = record as {
        CIVICNUMBER: number
        STREETNAME: string
      }
      return `${typedRecord.CIVICNUMBER} ${typedRecord.STREETNAME}`
    },

    cityProvince: (): string => 'Sault Ste. Marie, ON',

    latitude: 'LATITUDE',
    longitude: 'LONGITUDE'
  }
}

export default config
