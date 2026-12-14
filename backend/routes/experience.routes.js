const express = require('express')
const router = express.Router()
const { requireAuth } = require('@clerk/express')
const { getExperience, saveExperience } = require('../controllers/experience.controller')

router.get('/', requireAuth(), getExperience)
router.post('/', requireAuth(), saveExperience)

module.exports = router
