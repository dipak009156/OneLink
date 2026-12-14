require('dotenv').config()
const http = require('http')
const app = require('./app')
const logger = require('./utils/logger')
const { connectDB } = require('./utils/db.conn')
const { startKeepAlive } = require('./utils/keepAlive')

const PORT = process.env.PORT || 4000

async function startServer() {
  try {
    await connectDB()
  } catch (err) {
    logger.error(`Starting HTTP server without active DB connection: ${err.message}`)
  }

  const server = http.createServer(app)
  server.listen(PORT, () => {
    logger.info(`Server started on port ${PORT}`)
    startKeepAlive()
  })
}

startServer()
