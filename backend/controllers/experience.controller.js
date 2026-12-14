const User = require('../models/User')
const Experience = require('../models/Experience')
const logger = require('../utils/logger')

const VALID_STATUSES = new Set(['student', 'fresher', 'experience'])

// GET /api/experience
const getExperience = async (req, res) => {
  try {
    const clerkId = req.auth?.().userId
    if (!clerkId) return res.status(401).json({ message: 'Unauthorized' })

    const user = await User.findOne({ clerkId })
    if (!user) return res.status(404).json({ message: 'User not found' })

    const experience = await Experience.findOne({ userId: user._id })
    return res.status(200).json({ experience: experience || null })
  } catch (err) {
    logger.error(`getExperience error: ${err.message}`)
    return res.status(500).json({ message: 'Failed to fetch experience' })
  }
}

// POST /api/experience
const saveExperience = async (req, res) => {
  try {
    const clerkId = req.auth?.().userId
    if (!clerkId) return res.status(401).json({ message: 'Unauthorized' })

    const user = await User.findOne({ clerkId })
    if (!user) return res.status(404).json({ message: 'User not found' })

    const {
      currentRole,
      company,
      yearsOfExp,
      degree,
      college,
      graduationYear,
      status,
      headline,
      cgpa,
      startDate,
      endDate,
      currentlyWorking,
      experienceType,
      workExperiences,
    } = req.body

    const normalizedStatus = VALID_STATUSES.has(status) ? status : 'fresher'
    const normalizedWork = Array.isArray(workExperiences)
      ? workExperiences.map((w) => ({
          currentRole: w?.currentRole ? String(w.currentRole).trim() : '',
          company: w?.company ? String(w.company).trim() : '',
          startDate: w?.startDate ? String(w.startDate).trim() : '',
          endDate: w?.endDate ? String(w.endDate).trim() : '',
          currentlyWorking: Boolean(w?.currentlyWorking),
          experienceType: w?.experienceType ? String(w.experienceType).trim() : 'Full-time',
          description: w?.description ? String(w.description).trim() : '',
        }))
      : []

    const experience = await Experience.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          userId: user._id,
          currentRole: currentRole ? String(currentRole).trim() : '',
          company: company ? String(company).trim() : '',
          yearsOfExp: yearsOfExp ? String(yearsOfExp).trim() : '',
          degree: degree ? String(degree).trim() : '',
          college: college ? String(college).trim() : '',
          graduationYear: graduationYear ? String(graduationYear).trim() : '',
          status: normalizedStatus,
          headline: headline ? String(headline).trim() : '',
          cgpa: cgpa ? String(cgpa).trim() : '',
          startDate: startDate ? String(startDate).trim() : '',
          endDate: endDate ? String(endDate).trim() : '',
          currentlyWorking: Boolean(currentlyWorking),
          experienceType: experienceType ? String(experienceType).trim() : '',
          workExperiences: normalizedWork,
        },
      },
      { returnDocument: 'after', upsert: true }
    )

    logger.info(`Experience saved for user: ${user.username}`)
    return res.status(200).json({ message: 'Experience saved', experience })
  } catch (err) {
    logger.error(`saveExperience error: ${err.message}`)
    return res.status(500).json({ message: 'Failed to save experience' })
  }
}

module.exports = { getExperience, saveExperience }
