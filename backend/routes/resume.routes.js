const express = require('express')
const router = express.Router()
const asyncHandler = require('express-async-handler')
const { getResumeData } = require('../services/resumeData')
const { renderResume } = require('../services/resumeRenderer')
const { generatePdf } = require('../services/pdfGenerator')
const logger = require('../utils/logger')

// GET /api/resume/preview/:username
router.get('/preview/:username', asyncHandler(async (req, res) => {
  const { username } = req.params
  try {
    const data = await getResumeData(username)
    const html = renderResume(data)
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    return res.send(html)
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: 'User not found' })
    }
    logger.error(`Resume Preview Error for ${username}: ${err.message}`)
    return res.status(500).json({ message: err.message || 'Error previewing resume' })
  }
}))

// GET /api/resume/download/:username
router.get('/download/:username', asyncHandler(async (req, res) => {
  const { username } = req.params
  logger.info(`Resume download requested for: ${username}`)

  try {
    const data = await getResumeData(username)
    const html = renderResume(data)
    const pdfBuffer = await generatePdf(html)

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename="${username}_resume.pdf"`)
    res.send(pdfBuffer)

    logger.info(`Resume generated and sent for: ${username}`)
  } catch (err) {
    if (err.message === 'User not found') {
      return res.status(404).json({ message: 'User not found' })
    }
    logger.error(`Resume Error for ${username}: ${err.message}`)
    res.status(err.status || 500).json({ message: err.message || 'Error generating resume' })
  }
}))

module.exports = router
