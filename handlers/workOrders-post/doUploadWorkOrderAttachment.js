import fs from 'node:fs';
import { debuglog } from 'node:util';
import createWorkOrderAttachment from '../../database/workOrders/createWorkOrderAttachment.js';
import { DEBUG_NAMESPACE } from '../../debug.config.js';
import { getConfigProperty } from '../../helpers/config.helpers.js';
import { getAttachmentStoragePathForFileName } from '../../helpers/upload.helpers.js';
import { TRANSCRIPTION_IN_PROGRESS } from '../../tasks/transcriptions/constants.js';
const debug = debuglog(`${DEBUG_NAMESPACE}:workOrders-post:doUploadWorkOrderAttachment`);
export default async function handler(request, response) {
    const { file } = request;
    if (file === undefined) {
        response.json({
            success: false,
            message: 'No file uploaded.'
        });
        return;
    }
    const workOrderId = request.body.workOrderId;
    const generateWithTranscription = getConfigProperty('transcriptions.isEnabled') &&
        request.body.generateWithTranscription !== undefined;
    const attachmentDescription = generateWithTranscription
        ? TRANSCRIPTION_IN_PROGRESS
        : (request.body.attachmentDescription ?? '');
    const { filePath, fileSystemPath } = getAttachmentStoragePathForFileName(file.originalname);
    try {
        fs.copyFileSync(file.path, filePath);
        fs.unlinkSync(file.path);
        const workOrderAttachmentId = await createWorkOrderAttachment({
            workOrderId,
            attachmentFileName: file.originalname,
            attachmentFileType: file.mimetype,
            attachmentFileSizeInBytes: file.size,
            attachmentDescription,
            fileSystemPath
        }, request.session.user?.userName ?? '');
        if (workOrderAttachmentId === undefined) {
            throw new Error('Work order not found');
        }
        response.json({
            success: true,
            workOrderAttachmentId
        });
    }
    catch (error) {
        debug(`Error uploading attachment for ${getConfigProperty('workOrders.sectionNameSingular')} %s: %O`, workOrderId, error);
        try {
            if (fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
            }
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }
        catch (cleanupError) {
            debug('Error cleaning up files after upload failure: %O', cleanupError);
        }
        response.json({
            success: false,
            message: 'Failed to save attachment.'
        });
    }
}
