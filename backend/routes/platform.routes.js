const express = require('express')
const router = express.Router()
const { requireAuth } = require('@clerk/express')
const { connectGitHub, connectLeetCode, getStats } = require('../controllers/platform.controller')

router.post('/connect/github', requireAuth(), connectGitHub)
router.post('/connect/leetcode', requireAuth(), connectLeetCode)
router.get('/stats', requireAuth(), getStats)

module.exports = router
