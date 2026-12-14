const axios = require('axios')
const logger = require('./logger')

const DEFAULT_INTERVAL_MINUTES = 14

/**
 * Periodically pings the public /api/health endpoint on Render so the free tier
 * does not spin down after 15 minutes of inactivity.
 */
function startKeepAlive() {
  const targetBase = (process.env.KEEP_ALIVE_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/$/, '')
  const enabled = process.env.NODE_ENV === 'production' || process.env.ENABLE_KEEP_ALIVE === 'true'

  if (!enabled || !targetBase) {
    return null
  }

  const minutes = Math.max(parseInt(process.env.KEEP_ALIVE_INTERVAL_MINUTES, 10) || DEFAULT_INTERVAL_MINUTES, 1)
  const intervalMs = minutes * 60 * 1000
  const healthUrl = `${targetBase}/api/health`

  logger.info(`[KeepAlive] Scheduled every ${minutes} min → ${healthUrl}`)

  const timer = setInterval(async () => {
    try {
      await axios.get(healthUrl, { timeout: 10000 })
      logger.debug(`[KeepAlive] Ping OK → ${healthUrl}`)
    } catch (err) {
      logger.warn(`[KeepAlive] Ping failed: ${err.message}`)
    }
  }, intervalMs)

  timer.unref()
  return timer
}

module.exports = { startKeepAlive }
