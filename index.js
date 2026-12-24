import cluster from 'node:cluster';
import os from 'node:os';
import process from 'node:process';
import { debuglog } from 'node:util';
import { secondsToMillis } from '@cityssm/to-millis';
import exitHook, { gracefulExit } from 'exit-hook';
import { runConnectivityTestUntilSuccess } from './database/app/runConnectivityTest.js';
import { DEBUG_NAMESPACE } from './debug.config.js';
import { getConfigProperty } from './helpers/config.helpers.js';
import { validateSystemLists } from './helpers/startup.helpers.js';
import packageJson from './package.json' with { type: 'json' };
import { initializeTasks } from './tasks/taskInitializer.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:index`);
let shouldDoShutdown = false;
const activeWorkers = new Map();
let tasksChildProcesses;
function initializeCluster() {
    const directoryName = import.meta.dirname;
    const processCount = Math.min(getConfigProperty('application.maximumProcesses'), os.cpus().length * 2);
    const applicationName = getConfigProperty('application.applicationName');
    process.title = `${applicationName} (Primary)`;
    debug(`Primary pid:   ${process.pid}`);
    debug(`Primary title: ${process.title}`);
    debug(`Version:       ${packageJson.version}`);
    debug(`Launching ${processCount} worker processes...`);
    const clusterSettings = {
        exec: `${directoryName}/app/appProcess.js`
    };
    cluster.setupPrimary(clusterSettings);
    for (let index = 0; index < processCount; index += 1) {
        const worker = cluster.fork();
        activeWorkers.set(worker.process.pid ?? 0, worker);
    }
    cluster.on('message', (_worker, message) => {
        if (message.targetProcesses === 'task.notifications') {
            if (tasksChildProcesses.notifications === undefined) {
                debug('No notifications task process to relay message to');
            }
            else {
                debug(`Relaying message to task process: ${tasksChildProcesses.notifications.pid}`);
                tasksChildProcesses.notifications.send(message);
            }
        }
        else {
            for (const [pid, activeWorker] of activeWorkers) {
                if (activeWorker === undefined || pid === message.sourcePid) {
                    continue;
                }
                debug(`Relaying message to worker: ${pid}`);
                activeWorker.send(message);
            }
        }
        tasksChildProcesses.workOrderMsGraph?.send(message);
    });
    cluster.on('exit', (worker) => {
        debug(`Worker ${String(worker.process.pid ?? 0)} has been killed`);
        activeWorkers.delete(worker.process.pid ?? 0);
        if (shouldDoShutdown) {
            return;
        }
        const delaySeconds = 5 + 15 * Math.random();
        debug(`New worker will be started in ${delaySeconds.toFixed(0)} seconds...`);
        setTimeout(() => {
            const newWorker = cluster.fork();
            activeWorkers.set(newWorker.process.pid ?? 0, newWorker);
        }, secondsToMillis(delaySeconds));
    });
}
async function startApplication() {
    await runConnectivityTestUntilSuccess();
    await validateSystemLists();
    initializeCluster();
    tasksChildProcesses = initializeTasks();
    exitHook(() => {
        shouldDoShutdown = true;
        debug('Shutting down cluster workers...');
        for (const worker of activeWorkers.values()) {
            debug(`Killing worker ${worker.process.pid}`);
            worker.kill();
        }
        debug('Shutting down task child processes...');
        for (const childProcess of Object.values(tasksChildProcesses)) {
            debug(`Killing process ${childProcess.pid}`);
            childProcess.kill();
        }
    });
}
await startApplication();
if (process.env.STARTUP_TEST === 'true') {
    const killSeconds = 10;
    debug(`Killing processes in ${killSeconds} seconds...`);
    setTimeout(() => {
        debug('Killing processes');
        shouldDoShutdown = true;
        gracefulExit(0);
    }, secondsToMillis(killSeconds));
}
