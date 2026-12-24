import http from 'node:http';
import process from 'node:process';
import { debuglog } from 'node:util';
import exitHook, { gracefulExit } from 'exit-hook';
import { DEBUG_NAMESPACE, PROCESS_ID_MAX_DIGITS } from '../debug.config.js';
import { getConfigProperty } from '../helpers/config.helpers.js';
import { app, shutdownAbuseCheck } from './app.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:wwwProcess:${String(process.pid).padEnd(PROCESS_ID_MAX_DIGITS)}`);
function onError(error) {
    if (error.syscall !== 'listen') {
        throw error;
    }
    switch (error.code) {
        case 'EACCES': {
            debug('Requires elevated privileges');
            gracefulExit(1);
        }
        case 'EADDRINUSE': {
            debug('Port is already in use.');
            gracefulExit(1);
        }
        default: {
            throw error;
        }
    }
}
function onListening(server) {
    const addr = server.address();
    if (addr !== null) {
        const bind = typeof addr === 'string' ? `pipe ${addr}` : `port ${addr.port}`;
        debug(`HTTP Listening on ${bind}`);
    }
}
process.title = `${getConfigProperty('application.applicationName')} (Worker)`;
const httpPort = getConfigProperty('application.httpPort');
const httpServer = http.createServer(app);
httpServer
    .listen(httpPort)
    .on('error', onError)
    .on('listening', () => {
    onListening(httpServer);
});
exitHook(() => {
    debug('Closing HTTP');
    httpServer.close();
    shutdownAbuseCheck();
});
