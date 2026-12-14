const express = require('express')
const router = express.Router()
const { requireAuth } = require('@clerk/express')
const {
  syncUser,
  getCurrentUser,
  updateProfile,
  getPublicProfile,
  searchUsers,
  uploadProfilePicture,
} = require('../controllers/user.controller')
const { upload } = require('../utils/cloudinary.config')

router.get('/explore', searchUsers)
router.get('/u/:username', getPublicProfile)

router.get('/me', requireAuth(), getCurrentUser)
router.post('/sync', requireAuth(), syncUser)
router.post('/profile', requireAuth(), updateProfile)
router.post(
  '/profile-picture',
  requireAuth(),
  (req, res, next) => {
    upload.single('profilePicture')(req, res, (err) => {
      if (err) {
        return res.status(err.status || 400).json({ message: err.message || 'Invalid file upload' })
      }
      next()
    })
  },
  uploadProfilePicture
)

module.exports = router
