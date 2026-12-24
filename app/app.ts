import path from 'node:path'
import process from 'node:process'
import { debuglog } from 'node:util'

import {
  abuseCheck,
  clearAbuse,
  shutdown as shutdownAbuseCheck
} from '@cityssm/express-abuse-points'
import { SqliteSessionStore } from '@cityssm/sqlite-session-store'
import {
  millisecondsInOneHour,
  millisecondsInOneMinute,
  minutesToMillis
} from '@cityssm/to-millis'
import * as dateTimeFunctions from '@cityssm/utils-datetime'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import { doubleCsrf } from 'csrf-csrf'
import ejs from 'ejs'
import exitHook from 'exit-hook'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import session from 'express-session'
import createError, { type HttpError } from 'http-errors'

import { DEBUG_NAMESPACE, PROCESS_ID_MAX_DIGITS } from '../debug.config.js'
import * as permissionHandlers from '../handlers/permissions.js'
import { getSafeRedirectUrl } from '../helpers/authentication.helpers.js'
import { getCachedSettingValue } from '../helpers/cache/settings.cache.js'
import * as configFunctions from '../helpers/config.helpers.js'
import { getSessionSecret } from '../helpers/session.helpers.js'
import { getCsrfSecret } from '../helpers/settings.helpers.js'
import packageJson from '../package.json' with { type: 'json' }
import routerAdmin from '../routes/admin.js'
import routerApi from '../routes/api.js'
import routerAttachments from '../routes/attachments.js'
import routerDashboard from '../routes/dashboard.js'
import routerLogin from '../routes/login.js'
import routerShifts from '../routes/shifts.js'
import routerTimesheets from '../routes/timesheets.js'
import routerWorkOrders from '../routes/workOrders.js'

const debug = debuglog(
  `${DEBUG_NAMESPACE}:app:${String(process.pid).padEnd(PROCESS_ID_MAX_DIGITS)}`
)

const sessionCookieName = `${configFunctions.getConfigProperty('session.cookieName')}-${configFunctions.getConfigProperty('application.instance')}`

function hasSession(request: express.Request): boolean {
  return (
    Object.hasOwn(request.session, 'user') &&
    Object.hasOwn(request.cookies, sessionCookieName)
  )
}

/*
 * INITIALIZE APP
 */

export const app = express()

app.use((request, _response, next) => {
  debug(`${request.method} ${request.url}`)
  next()
})

/*
 * Configure Views
 */

app
  .set('views', 'views')
  .set('view engine', 'ejs')
  // eslint-disable-next-line @typescript-eslint/strict-void-return
  .engine('ejs', async (ejsPath, data, callback) => {
    try {
      const html = await ejs.renderFile(ejsPath, data, { async: true })
      callback(undefined, html)
    } catch (error) {
      callback(error, '')
    }
  })

/*
 * Adjust headers
 */

app.disable('x-powered-by')

if (configFunctions.getConfigProperty('reverseProxy.disableEtag')) {
  app.set('etag', false)
}

if (!configFunctions.getConfigProperty('reverseProxy.disableCompression')) {
  app.use(compression())
}

if (configFunctions.getConfigProperty('reverseProxy.trafficIsForwarded')) {
  app.set('trust proxy', 1)
}

/*
 * Parsers
 */

const parseLimit = '100kb'

app.use(express.json({ limit: parseLimit }))

app.use(
  express.urlencoded({
    extended: false,
    limit: parseLimit
  })
)

app.use(cookieParser())

/*
 * URL Prefix
 */

const urlPrefix = configFunctions.getConfigProperty('reverseProxy.urlPrefix')

if (urlPrefix !== '') {
  debug(`urlPrefix = ${urlPrefix}`)

  app.all('', (_request, response) => {
    response.redirect(urlPrefix)
  })
}

/*
 * Rate Limiter
 */

if (!configFunctions.getConfigProperty('reverseProxy.disableRateLimit')) {
  app.use(
    rateLimit({
      limit: 2000,
      windowMs: millisecondsInOneMinute
    })
  )
}

/*
 * Static content
 */

app
  .use(urlPrefix, express.static('public'))
  .use(`${urlPrefix}/lib/bulma`, express.static('node_modules/bulma/css'))
  .use(
    `${urlPrefix}/lib/flatpickr`,
    express.static('node_modules/flatpickr/dist')
  )

  .use(
    `${urlPrefix}/lib/cityssm-bulma-js/bulma-js.js`,
    express.static('node_modules/@cityssm/bulma-js/dist/bulma-js.js')
  )
  .use(
    `${urlPrefix}/lib/cityssm-fa-glow`,
    express.static('node_modules/@cityssm/fa-glow')
  )
  .use(
    `${urlPrefix}/lib/cityssm-bulma-sticky-table`,
    express.static('node_modules/@cityssm/bulma-sticky-table')
  )
  .use(
    `${urlPrefix}/lib/cityssm-bulma-webapp-js`,
    express.static('node_modules/@cityssm/bulma-webapp-js/dist')
  )
  .use(
    `${urlPrefix}/lib/dompurify`,
    express.static('node_modules/dompurify/dist')
  )
  .use(`${urlPrefix}/lib/echarts`, express.static('node_modules/echarts/dist'))
  .use(
    `${urlPrefix}/lib/fa`,
    express.static('node_modules/@fortawesome/fontawesome-free')
  )
  .use(`${urlPrefix}/lib/leaflet`, express.static('node_modules/leaflet/dist'))
  .use(`${urlPrefix}/lib/marked`, express.static('node_modules/marked/lib'))
  .use(`${urlPrefix}/lib/sortablejs`, express.static('node_modules/sortablejs'))

/*
 * SESSION MANAGEMENT
 */

const sqliteSessionStore = new SqliteSessionStore({
  databaseFilePath: path.join(
    'data',
    `sessions-${configFunctions.getConfigProperty('application.instance')}.db`
  )
})

// Initialize session
app.use(
  session({
    name: sessionCookieName,

    cookie: {
      maxAge: configFunctions.getConfigProperty('session.maxAgeMillis'),
      sameSite: 'strict'
    },
    secret: getSessionSecret(),
    store: sqliteSessionStore,

    resave: true,
    rolling: true,
    saveUninitialized: false
  })
)

// Redirect logged in users
const sessionCheckHandler = (
  request: express.Request,
  response: express.Response,
  next: express.NextFunction
): void => {
  if (hasSession(request)) {
    next()
    return
  }

  response.clearCookie(sessionCookieName)

  const redirectUrl = getSafeRedirectUrl(request.originalUrl)

  response.redirect(
    `${urlPrefix}/login?redirect=${encodeURIComponent(redirectUrl)}`
  )
}

/*
 * Locals
 */

app.use((request, response, next) => {
  response.locals.buildNumber = packageJson.version

  response.locals.user = request.session.user

  response.locals.configFunctions = configFunctions
  response.locals.dateTimeFunctions = dateTimeFunctions

  response.locals.settingFunctions = {
    getSettingValue: getCachedSettingValue
  }

  response.locals.urlPrefix = urlPrefix

  if (configFunctions.getConfigProperty('reverseProxy.disableCsrf')) {
    response.locals.csrfToken = ''
  }

  next()
})

/*
 * LOGIN / LOGOUT
 * Before CSRF Protection
 */

const loginAbuseCheck = abuseCheck({
  byIP: !configFunctions.getConfigProperty('reverseProxy.trafficIsForwarded'),
  byXForwardedFor: configFunctions.getConfigProperty(
    'reverseProxy.trafficIsForwarded'
  ),

  abusePoints: 1,
  abusePointsMax: 5,

  clearIntervalMillis: millisecondsInOneHour,

  // eslint-disable-next-line @typescript-eslint/no-magic-numbers
  expiryMillis: minutesToMillis(5),

  abuseMessageText: 'Too many login attempts. Please try again later.'
})

exitHook(() => {
  shutdownAbuseCheck()
})

app.use(`${urlPrefix}/login`, loginAbuseCheck, routerLogin)

app.get(`${urlPrefix}/logout`, (request, response) => {
  if (hasSession(request)) {
    request.session.destroy(() => {
      clearAbuse(request as unknown as Express.Request)
      response.clearCookie(sessionCookieName)
      response.redirect(`${urlPrefix}/`)
    })
  } else {
    response.redirect(`${urlPrefix}/login`)
  }
})

/*
 * CSRF PROTECTION
 */

if (!configFunctions.getConfigProperty('reverseProxy.disableCsrf')) {
  const csrfSecret = await getCsrfSecret()

  const {
    doubleCsrfProtection, // This is the default CSRF protection middleware.
    generateCsrfToken // Use this in your routes to provide a CSRF token.
  } = doubleCsrf({
    getSecret: (_request) => csrfSecret, // Return a secret for the request
    getSessionIdentifier: (request) => request.session.id, // Return the requests unique identifier
    skipCsrfProtection(request) {
      return (
        hasSession(request) &&
        request.path.endsWith('/doUploadWorkOrderAttachment')
      )
    }
  })

  app.use(doubleCsrfProtection)

  app.use((request, response, next) => {
    response.locals.csrfToken = generateCsrfToken(request, response)

    next()
  })
}

/*
 * ROUTES
 */

app.get(`${urlPrefix}/`, sessionCheckHandler, (_request, response) => {
  response.redirect(`${urlPrefix}/dashboard`)
})

app.use(`${urlPrefix}/dashboard`, sessionCheckHandler, routerDashboard)

app.use(`${urlPrefix}/attachments`, routerAttachments)

if (configFunctions.getConfigProperty('shifts.isEnabled')) {
  app.use(
    `${urlPrefix}/${configFunctions.getConfigProperty('shifts.router')}`,
    sessionCheckHandler,
    (request, response, next) => {
      if (request.session.user?.userProperties.shifts.canView ?? false) {
        next()
      } else {
        response.status(403).send('Forbidden')
      }
    },
    routerShifts
  )
}

if (configFunctions.getConfigProperty('workOrders.isEnabled')) {
  app.use(
    `${urlPrefix}/${configFunctions.getConfigProperty('workOrders.router')}`,
    sessionCheckHandler,
    (request, response, next) => {
      if (request.session.user?.userProperties.workOrders.canView ?? false) {
        next()
      } else {
        response.status(403).send('Forbidden')
      }
    },
    routerWorkOrders
  )
}

if (configFunctions.getConfigProperty('timesheets.isEnabled')) {
  app.use(
    `${urlPrefix}/${configFunctions.getConfigProperty('timesheets.router')}`,
    sessionCheckHandler,
    (request, response, next) => {
      if (request.session.user?.userProperties.timesheets.canView ?? false) {
        next()
      } else {
        response.status(403).send('Forbidden')
      }
    },
    routerTimesheets
  )
}

app.use(`${urlPrefix}/api`, routerApi)

app.use(
  `${urlPrefix}/admin`,
  sessionCheckHandler,
  permissionHandlers.adminGetHandler,
  routerAdmin
)

if (configFunctions.getConfigProperty('session.doKeepAlive')) {
  app.all(`${urlPrefix}/keepAlive`, (request, response) => {
    response.json({
      activeSession: request.session.user !== undefined
    })
  })
}

/*
 * Error handling
 */

// Catch 404 and forward to error handler
app.use(
  (
    _request: express.Request,
    _response: express.Response,
    next: express.NextFunction
  ) => {
    next(createError(404))
  }
)

// Error handler
app.use(
  (
    error: Partial<HttpError>,
    request: express.Request,
    response: express.Response,
    _next: express.NextFunction
  ) => {
    // Set locals, only providing error in development
    response.locals.message = error.message
    response.locals.error =
      request.app.get('env') === 'development' ? error : {}

    response.locals.configFunctions = configFunctions
    response.locals.urlPrefix = configFunctions.getConfigProperty(
      'reverseProxy.urlPrefix'
    )

    // Render the error page
    response.status(error.status ?? 500)
    response.render('error')
  }
)

export default app

export { shutdown as shutdownAbuseCheck } from '@cityssm/express-abuse-points'
