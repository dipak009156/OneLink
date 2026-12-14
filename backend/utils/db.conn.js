const dns = require('dns')
const mongoose = require('mongoose')
const logger = require('./logger')

const STATE = process.env.NODE_ENV || 'development'
const DEFAULT_LOCAL_DB_URL = 'mongodb://127.0.0.1:27017/OneLink'
const DBURL =
  STATE === 'production'
    ? process.env.ATLAS_DB_URL
    : process.env.LOCAL_DB_URL || process.env.ATLAS_DB_URL || DEFAULT_LOCAL_DB_URL

if (!DBURL) {
  logger.error(`Database URL is not configured for NODE_ENV=${STATE}`)
  throw new Error(`Database URL is not configured for NODE_ENV=${STATE}`)
}

let connectPromise = null

async function connectWithDnsGuard() {
  try {
    return await mongoose.connect(DBURL, { serverSelectionTimeoutMS: 10000 })
  } catch (err) {
    const isSrvLookupFailure =
      DBURL.startsWith('mongodb+srv://') &&
      /querySrv\s+(ECONNREFUSED|ETIMEOUT|ENOTFOUND)/i.test(err.message || '')

    if (!isSrvLookupFailure) {
      throw err
    }

    // Node's c-ares resolver can fail SRV lookups when local DNS is 127.0.0.1/::1
    logger.warn(`[DB] SRV DNS lookup failed (${err.message}); retrying with public DNS resolvers`)
    dns.setServers(['8.8.8.8', '1.1.1.1'])
    return mongoose.connect(DBURL, { serverSelectionTimeoutMS: 10000 })
  }
}

function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve(mongoose.connection)
  }
  if (!connectPromise) {
    connectPromise = connectWithDnsGuard()
      .then((conn) => {
        logger.info(`Database connected successfully (${STATE})`)
        return conn
      })
      .catch((err) => {
        connectPromise = null
        logger.error(`Database connection failed: ${err.message}`)
        throw err
      })
  }
  return connectPromise
}

function getDbStatus() {
  return {
    connected: mongoose.connection.readyState === 1,
    readyState: mongoose.connection.readyState,
  }
}

module.exports = { connectDB, getDbStatus }
