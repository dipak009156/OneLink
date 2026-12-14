const express = require('express')
const router = express.Router()
const { requireAuth } = require('@clerk/express')
const { getPreferences, savePreferences, updateUsername, deleteAccount } = require('../controllers/settings.controller')

router.get('/preferences', requireAuth(), getPreferences)
router.post('/preferences', requireAuth(), savePreferences)
router.put('/username', requireAuth(), updateUsername)
router.delete('/account', requireAuth(), deleteAccount)

module.exports = router
