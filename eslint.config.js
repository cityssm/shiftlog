import configWebApp, { defineConfig } from 'eslint-config-cityssm';
const escapedMethods = [
    'cityssm.dateToString',
    'cityssm.escapeHTML',
    'DOMPurify.sanitize',
    'exports.shiftLog.buildShiftURL',
    'exports.shiftLog.buildWorkOrderURL',
    'exports.shiftLog.buildTimesheetURL'
];
export const config = defineConfig(configWebApp, {
    files: ['**/*.ts'],
    languageOptions: {
        parserOptions: {
            projectService: true
        }
    },
    rules: {
        '@typescript-eslint/no-unsafe-type-assertion': 'off',
        'browser-security/no-innerhtml': [
            'error',
            {
                trustedSanitizers: escapedMethods
            }
        ],
        'require-unicode-regexp': 'off',
        'unicorn/consistent-compound-words': [
            'error',
            {
                allowList: {
                    syncUserName: true,
                    systemUserName: true,
                    taskUserName: true,
                    userName: true,
                    UserName: true
                }
            }
        ],
        'unicorn/name-replacements': [
            'error',
            {
                allowList: {
                    application: true,
                    Application: true,
                    Configuration: true
                }
            }
        ]
    }
});
export default config;
