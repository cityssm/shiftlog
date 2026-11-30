import { clearAbuse, recordAbuse } from '@cityssm/express-abuse-points'
import Debug from 'debug'
import { type Request, type Response, Router } from 'express'

import addUser from '../database/users/addUser.js'
import { getUserCount } from '../database/users/getUsers.js'
import updateUser from '../database/users/updateUser.js'
import { DEBUG_NAMESPACE } from '../debug.config.js'
import {
  authenticate,
  getSafeRedirectUrl
} from '../helpers/authentication.helpers.js'
import { getConfigProperty } from '../helpers/config.helpers.js'
import { getUser, SYSTEM_USER } from '../helpers/user.helpers.js'

const debug = Debug(`${DEBUG_NAMESPACE}:routes:login`)

export const router = Router()

let hasUsers = false

function getHandler(request: Request, response: Response): void {
  const sessionCookieName = getConfigProperty('session.cookieName')

  if (
    request.session.user !== undefined &&
    request.cookies[sessionCookieName] !== undefined
  ) {
    const redirectUrl = getSafeRedirectUrl(
      (request.query.redirect ?? '') as string
    )

    response.redirect(redirectUrl)
  } else {
    response.render('login', {
      message: '',
      redirect: request.query.redirect,
      userName: ''
    })
  }
}

async function postHandler(
  request: Request<
    unknown,
    unknown,
    { password: string; redirect: string; userName: string }
  >,
  response: Response
): Promise<void> {
  const userName =
    typeof request.body.userName === 'string' ? request.body.userName : ''

  const passwordPlain =
    typeof request.body.password === 'string' ? request.body.password : ''

  const unsafeRedirectUrl = request.body.redirect

  const redirectUrl = getSafeRedirectUrl(
    typeof unsafeRedirectUrl === 'string' ? unsafeRedirectUrl : ''
  )

  /*
   * Authenticate User
   */

  const isAuthenticated = await authenticate(userName, passwordPlain)

  /*
   * Get User Object
   */

  let userObject: User | undefined

  if (isAuthenticated) {
    userObject = await getUser(userName)
  }

  if (isAuthenticated && userObject === undefined && !hasUsers) {
    debug('Checking for existing users in database...')

    const currentUserCount = await getUserCount()

    if (currentUserCount === 0) {
      debug(`Creating initial admin user: ${userName}`)

      const success = await addUser(userName, SYSTEM_USER)

      if (success) {
        // eslint-disable-next-line require-atomic-updates
        hasUsers = true

        await updateUser(
          {
            isActive: true,
            userName,

            shifts_canManage: false,
            shifts_canUpdate: false,
            shifts_canView: false,

            workOrders_canManage: false,
            workOrders_canUpdate: false,
            workOrders_canView: false,

            timesheets_canManage: false,
            timesheets_canUpdate: false,
            timesheets_canView: false,

            isAdmin: true
          },
          SYSTEM_USER
        )
      }

      userObject = await getUser(userName)
    } else {
      // eslint-disable-next-line require-atomic-updates
      hasUsers = true
    }
  }

  if (isAuthenticated && userObject !== undefined) {
    clearAbuse(request as unknown as Express.Request)

    request.session.regenerate((error) => {
      if (error !== null && error !== undefined) {
        response.render('login', {
          message: 'Login Failed',
          redirect: redirectUrl,
          userName
        })

        return
      }

      // Override user permissions based on config file

      if (!getConfigProperty('workOrders.isEnabled')) {
        userObject.userProperties.workOrders.canView = false
        userObject.userProperties.workOrders.canUpdate = false
        userObject.userProperties.workOrders.canManage = false
      }

      if (!getConfigProperty('shifts.isEnabled')) {
        userObject.userProperties.shifts.canView = false
        userObject.userProperties.shifts.canUpdate = false
        userObject.userProperties.shifts.canManage = false
      }

      if (!getConfigProperty('timesheets.isEnabled')) {
        userObject.userProperties.timesheets.canView = false
        userObject.userProperties.timesheets.canUpdate = false
        userObject.userProperties.timesheets.canManage = false
      }

      request.session.user = userObject

      response.redirect(redirectUrl)
    })
  } else {
    recordAbuse(request as unknown as Express.Request)

    response.render('login', {
      message: 'Login Failed',
      redirect: redirectUrl,
      userName
    })
  }
}

router.route('/').get(getHandler).post(postHandler)

export default router
