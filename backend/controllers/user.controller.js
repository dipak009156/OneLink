const User = require('../models/User')
const Profile = require('../models/Profile')
const Preferences = require('../models/Preferences')
const Project = require('../models/Project')
const Experience = require('../models/Experience')
const GitHub = require('../models/GitHub')
const LeetCode = require('../models/LeetCode')
const logger = require('../utils/logger')

function sanitizeUsername(raw, fallbackSeed = 'dev') {
  const base = (raw || fallbackSeed || 'dev')
    .toString()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 24)
  return base.length >= 3 ? base : `dev_${Math.random().toString(36).slice(2, 7)}`
}

const syncUser = async (req, res) => {
  const clerkId = req.auth?.().userId
  if (!clerkId) {
    return res.status(401).json({ message: 'Unauthorized' })
  }

  const rawEmail = req.body?.email
  const email = (rawEmail && String(rawEmail).trim().toLowerCase()) || `${clerkId.replace(/[^a-z0-9_-]/gi, '')}@onelink.local`
  const emailPrefix = email.split('@')[0]
  const requestedUsername = req.body?.username || emailPrefix
  const name = req.body?.name || req.body?.fullName || ''

  try {
    let user = await User.findOne({ clerkId })

    if (!user) {
      let candidate = sanitizeUsername(requestedUsername, emailPrefix)
      const existingByUsername = await User.findOne({ username: candidate })
      if (existingByUsername) {
        candidate = `${candidate.slice(0, 20)}_${Math.random().toString(36).slice(2, 6)}`
      }

      const existingByEmail = await User.findOne({ email })
      if (existingByEmail) {
        user = existingByEmail
        if (user.clerkId !== clerkId) {
          user.clerkId = clerkId
          await user.save()
        }
      } else {
        user = await User.create({
          clerkId,
          username: candidate,
          email,
          profilePicture: req.body?.profilePicture || '',
        })
      }

      await Promise.all([
        Profile.findOneAndUpdate(
          { userId: user._id },
          { $setOnInsert: { userId: user._id, name: name || user.username, skills: [] } },
          { upsert: true }
        ),
        Preferences.findOneAndUpdate(
          { userId: user._id },
          { $setOnInsert: { userId: user._id } },
          { upsert: true }
        ),
      ])

      logger.info(`New user synced: ${user.username}`)
      return res.status(201).json({ message: 'User created', user })
    }

    return res.status(200).json({ message: 'User already exists', user })
  } catch (err) {
    logger.error(`syncUser error: ${err.message}`)
    return res.status(500).json({ message: 'Server error' })
  }
}

const getCurrentUser = async (req, res) => {
  try {
    const clerkId = req.auth?.().userId
    if (!clerkId) {
      return res.status(401).json({ message: 'Unauthorized' })
    }

    const user = await User.findOne({ clerkId })
    if (!user) {
      return res.status(404).json({ message: 'User not found in DB' })
    }

    const userId = user._id
    const [profile, preferences, projects, experience, github, leetcode] = await Promise.all([
      Profile.findOne({ userId }),
      Preferences.findOne({ userId }),
      Project.find({ userId }).sort({ order: 1, createdAt: -1 }),
      Experience.findOne({ userId }),
      GitHub.findOne({ userId }),
      LeetCode.findOne({ userId }),
    ])

    return res.status(200).json({
      user: {
        _id: user._id,
        clerkId: user.clerkId,
        username: user.username,
        email: user.email,
        profilePicture: user.profilePicture,
      },
      profile,
      preferences,
      projects,
      experience,
      github,
      leetcode,
    })
  } catch (err) {
    logger.error(`getCurrentUser error: ${err.message}`)
    return res.status(500).json({ message: 'Server error' })
  }
}

const updateProfile = async (req, res) => {
  try {
    const clerkId = req.auth?.().userId
    if (!clerkId) {
      logger.warn('Unauthorized: No userId found in req.auth()')
      return res.status(401).json({ message: 'Unauthorized: No userId found' })
    }

    const user = await User.findOne({ clerkId })
    if (!user) return res.status(404).json({ message: 'User not found in DB' })

    const {
      name,
      title,
      summary,
      location,
      isOpenToWork,
      githubUsername,
      leetcodeUsername,
      socialLinks,
      skills,
    } = req.body

    const profileData = { userId: user._id }
    if (name !== undefined) profileData.name = String(name).trim()
    if (title !== undefined) profileData.title = String(title).trim()
    if (summary !== undefined) profileData.summary = String(summary).trim()
    if (location !== undefined) profileData.location = String(location).trim()
    if (isOpenToWork !== undefined) profileData.isOpenToWork = Boolean(isOpenToWork)
    if (githubUsername !== undefined) profileData.githubUsername = String(githubUsername).trim()
    if (leetcodeUsername !== undefined) profileData.leetcodeUsername = String(leetcodeUsername).trim()
    if (socialLinks !== undefined && typeof socialLinks === 'object' && socialLinks !== null) {
      profileData.socialLinks = {
        linkedin: socialLinks.linkedin ? String(socialLinks.linkedin).trim() : '',
        twitter: socialLinks.twitter ? String(socialLinks.twitter).trim() : '',
        portfolio: socialLinks.portfolio ? String(socialLinks.portfolio).trim() : '',
      }
    }
    if (skills !== undefined) {
      profileData.skills = Array.isArray(skills)
        ? [...new Set(skills.map((s) => String(s).trim()).filter(Boolean))]
        : []
    }

    const profile = await Profile.findOneAndUpdate(
      { userId: user._id },
      { $set: profileData },
      { returnDocument: 'after', upsert: true }
    )

    logger.info(`Profile updated for user: ${user.username}`)
    return res.status(200).json({ message: 'Profile updated', profile })
  } catch (err) {
    logger.error(`updateProfile error: ${err.message}`)
    return res.status(500).json({ message: 'Server error' })
  }
}

const uploadProfilePicture = async (req, res) => {
  try {
    const clerkId = req.auth?.().userId
    if (!clerkId) return res.status(401).json({ message: 'Unauthorized' })

    if (!req.file || !req.file.path) {
      return res.status(400).json({ message: 'No file uploaded' })
    }

    const imageUrl = req.file.path

    const user = await User.findOneAndUpdate(
      { clerkId },
      { $set: { profilePicture: imageUrl } },
      { returnDocument: 'after' }
    )

    if (!user) return res.status(404).json({ message: 'User not found' })

    await Profile.findOneAndUpdate(
      { userId: user._id },
      { $set: { avatarUrl: imageUrl } }
    )

    logger.info(`Profile picture updated for user: ${user.username}`)
    return res.status(200).json({
      message: 'Profile picture updated',
      profilePicture: user.profilePicture,
    })
  } catch (err) {
    logger.error(`uploadProfilePicture error: ${err.message}`)
    return res.status(500).json({ message: 'Server error' })
  }
}

const getPublicProfile = async (req, res) => {
  try {
    const { username } = req.params

    const user = await User.findOne({ username: username.toLowerCase() })
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }

    const userId = user._id
    const isSelfCheck = req.query.self === 'true'

    const [
      profile,
      preferences,
      projects,
      experience,
      github,
      leetcode,
    ] = await Promise.all([
      isSelfCheck
        ? Profile.findOne({ userId })
        : Profile.findOneAndUpdate({ userId }, { $inc: { views: 1 } }, { returnDocument: 'after' }),
      Preferences.findOne({ userId }),
      Project.find({ userId }).sort({ isFeatured: -1, order: 1, createdAt: -1 }),
      Experience.find({ userId }).sort({ startDate: -1 }),
      GitHub.findOne({ userId }),
      LeetCode.findOne({ userId }),
    ])

    return res.status(200).json({
      user: {
        username: user.username,
        profilePicture: user.profilePicture,
        email: preferences?.showContact ? user.email : undefined,
      },
      profile,
      preferences,
      projects,
      experience,
      github,
      leetcode,
    })
  } catch (err) {
    logger.error(`getPublicProfile error: ${err.message}`)
    return res.status(500).json({ message: 'Server error' })
  }
}

const searchUsers = async (req, res) => {
  try {
    const q = req.query.q ? req.query.q.trim().toLowerCase() : ''
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 50, 1), 100)

    const [users, profiles, githubs, leetcodes] = await Promise.all([
      User.find().lean(),
      Profile.find().lean(),
      GitHub.find().lean(),
      LeetCode.find().lean(),
    ])

    const profileMap = new Map(profiles.map((p) => [p.userId.toString(), p]))
    const githubMap = new Map(githubs.map((g) => [g.userId.toString(), g]))
    const leetcodeMap = new Map(leetcodes.map((l) => [l.userId.toString(), l]))

    const colors = ['bg-violet-500', 'bg-cyan-500', 'bg-orange-500', 'bg-blue-500', 'bg-emerald-500', 'bg-rose-500']
    const results = []

    for (const user of users) {
      const uid = user._id.toString()
      const profile = profileMap.get(uid) || {}
      const gh = githubMap.get(uid) || {}
      const lc = leetcodeMap.get(uid) || {}

      const fullSkills = Array.isArray(profile.skills) ? profile.skills : []
      const skillsArray = fullSkills.slice(0, 4)

      const name = profile.name || user.username
      const initials = name.split(/\s+/).filter(Boolean).map((n) => n[0]).join('').substring(0, 2).toUpperCase() || 'DV'
      const colorIndex = parseInt(uid.substring(uid.length - 1), 16) % colors.length

      const dev = {
        username: user.username,
        name,
        title: profile.title || 'Developer',
        isOpenToWork: Boolean(profile.isOpenToWork),
        initials,
        avatarColor: colors[colorIndex],
        profilePicture: user.profilePicture || '',
        skills: skillsArray,
        repos: gh.repos ? gh.repos.length : 0,
        leetcode: lc.totalSolved || 0,
      }

      if (q) {
        const matchesName = dev.name.toLowerCase().includes(q)
        const matchesUsername = dev.username.toLowerCase().includes(q)
        const matchesTitle = dev.title.toLowerCase().includes(q)
        const matchesSkill = fullSkills.some((s) => s.toLowerCase().includes(q))
        if (!matchesName && !matchesUsername && !matchesTitle && !matchesSkill) {
          continue
        }
      }

      results.push(dev)
    }

    return res.status(200).json(results.slice(0, limit))
  } catch (err) {
    logger.error(`searchUsers error: ${err.message}`)
    return res.status(500).json({ message: 'Server error' })
  }
}

module.exports = {
  syncUser,
  getCurrentUser,
  updateProfile,
  getPublicProfile,
  searchUsers,
  uploadProfilePicture,
}
