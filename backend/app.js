const express = require('express')
const { clerkMiddleware } = require('@clerk/express')
const helmet = require('helmet')
const rateLimit = require('express-rate-limit')
const morgan = require('morgan')
const cors = require('cors')
const logger = require('./utils/logger')
const { getDbStatus } = require('./utils/db.conn')

const app = express()

// Required behind Render/Vercel reverse proxies so rate-limiter reads client IP from X-Forwarded-For
app.set('trust proxy', 1)

app.use(helmet())

const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/$/, ''))
  .filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      return callback(null, true)
    }
    return callback(new Error('Not allowed by CORS'))
  },
  credentials: true,
}))

app.use(morgan(':method :url :status :res[content-length] bytes - :response-time ms', {
  stream: { write: (msg) => logger.http(msg.trim()) },
}))

app.use(clerkMiddleware())

app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 100 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests, please try again later.' },
})

const strictLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: process.env.NODE_ENV === 'production' ? 10 : 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Rate limit exceeded. Please slow down.' },
})

const userRoutes = require('./routes/user.routes')
const platformRoutes = require('./routes/platform.routes')
const projectRoutes = require('./routes/project.routes')
const experienceRoutes = require('./routes/experience.routes')
const settingsRoutes = require('./routes/settings.routes')
const resumeRoutes = require('./routes/resume.routes')

app.get('/', (req, res) => {
  res.send('OneLink Backend is running')
})

app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    db: getDbStatus(),
  })
})

app.use('/api', apiLimiter)
app.use('/api/users/explore', strictLimiter)
app.use('/api/resume', strictLimiter)

app.use('/api/users', userRoutes)
app.use('/api/platform', platformRoutes)
app.use('/api/projects', projectRoutes)
app.use('/api/experience', experienceRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/resume', resumeRoutes)

app.use((err, req, res, next) => {
  const errorMsg = err.message || err.toString() || 'Unknown Error'
  logger.error(`Express Error: ${errorMsg}`)
  if (err.stack) logger.error(err.stack)

  res.status(err.status || 500).json({
    message: errorMsg || 'An unexpected error occurred',
  })
})

module.exports = app
