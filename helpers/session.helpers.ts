import crypto from 'node:crypto'
import fs from 'node:fs'
import { getConfigProperty } from './config.helpers.js'

export function getSessionSecret(): string {
  const secretFilePath = `data/session-secret-${getConfigProperty('application.instance')}.txt`

  if (!fs.existsSync(secretFilePath)) {
    const secret = crypto.randomBytes(128).toString('hex')

    // eslint-disable-next-line node-security/no-toctou-vulnerability
    fs.writeFileSync(secretFilePath, secret)
  }

  return fs.readFileSync(secretFilePath, 'utf8')
}
