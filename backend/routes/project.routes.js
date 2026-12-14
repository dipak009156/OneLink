const express = require('express')
const router = express.Router()
const { requireAuth } = require('@clerk/express')
const { getProjects, createProject, updateProject, deleteProject } = require('../controllers/project.controller')

router.get('/', requireAuth(), getProjects)
router.post('/', requireAuth(), createProject)
router.put('/:id', requireAuth(), updateProject)
router.delete('/:id', requireAuth(), deleteProject)

module.exports = router
