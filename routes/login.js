import { debuglog } from 'node:util';
import { clearAbuse, recordAbuse } from '@cityssm/express-abuse-points';
import { Router } from 'express';
import addUser from '../database/users/addUser.js';
import { getUserCount } from '../database/users/getUsers.js';
import updateUser from '../database/users/updateUser.js';
import { DEBUG_NAMESPACE } from '../debug.config.js';
import { authenticate, getSafeRedirectUrl } from '../helpers/authentication.helpers.js';
import { getConfigProperty } from '../helpers/config.helpers.js';
import { getUser, SYSTEM_USER } from '../helpers/user.helpers.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:routes:login`);
export const router = Router();
let hasUsers = false;
function getHandler(request, response) {
    const sessionCookieName = getConfigProperty('session.cookieName');
    if (request.session.user === undefined ||
        request.cookies[sessionCookieName] === undefined) {
        response.render('login', {
            message: '',
            redirect: request.query.redirect,
            userName: ''
        });
    }
    else {
        const redirectUrl = getSafeRedirectUrl((request.query.redirect ?? ''));
        response.redirect(redirectUrl);
    }
}
async function postHandler(request, response) {
    const userName = typeof request.body.userName === 'string' ? request.body.userName : '';
    const passwordPlain = typeof request.body.password === 'string' ? request.body.password : '';
    const unsafeRedirectUrl = request.body.redirect;
    const redirectUrl = getSafeRedirectUrl(typeof unsafeRedirectUrl === 'string' ? unsafeRedirectUrl : '');
    const isAuthenticated = await authenticate(userName, passwordPlain);
    let userObject;
    if (isAuthenticated) {
        userObject = await getUser(userName);
    }
    if (isAuthenticated && userObject === undefined && !hasUsers) {
        debug('Checking for existing users in database...');
        const currentUserCount = await getUserCount();
        if (currentUserCount === 0) {
            debug(`Creating initial admin user: ${userName}`);
            const success = await addUser(userName, SYSTEM_USER);
            if (success) {
                hasUsers = true;
                await updateUser({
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
                }, SYSTEM_USER);
            }
            userObject = await getUser(userName);
        }
        else {
            hasUsers = true;
        }
    }
    if (isAuthenticated && userObject !== undefined) {
        clearAbuse(request);
        request.session.regenerate((error) => {
            if (error !== null && error !== undefined) {
                response.render('login', {
                    message: 'Login Failed',
                    redirect: redirectUrl,
                    userName
                });
                return;
            }
            if (!getConfigProperty('workOrders.isEnabled')) {
                userObject.userProperties.workOrders.canView = false;
                userObject.userProperties.workOrders.canUpdate = false;
                userObject.userProperties.workOrders.canManage = false;
            }
            if (!getConfigProperty('shifts.isEnabled')) {
                userObject.userProperties.shifts.canView = false;
                userObject.userProperties.shifts.canUpdate = false;
                userObject.userProperties.shifts.canManage = false;
            }
            if (!getConfigProperty('timesheets.isEnabled')) {
                userObject.userProperties.timesheets.canView = false;
                userObject.userProperties.timesheets.canUpdate = false;
                userObject.userProperties.timesheets.canManage = false;
            }
            request.session.user = userObject;
            response.redirect(redirectUrl);
        });
    }
    else {
        recordAbuse(request);
        response.render('login', {
            message: 'Login Failed',
            redirect: redirectUrl,
            userName
        });
    }
}
router.route('/').get(getHandler).post(postHandler);
export default router;
