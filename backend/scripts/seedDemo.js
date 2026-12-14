require('dotenv').config()
const { connectDB } = require('../utils/db.conn')
const mongoose = require('mongoose')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Preferences = require('../models/Preferences')
const Project = require('../models/Project')
const Experience = require('../models/Experience')
const GitHub = require('../models/GitHub')
const LeetCode = require('../models/LeetCode')

const DEMO_DEVS = [
  {
    clerkId: 'dev_alexmercer',
    username: 'alexmercer',
    email: 'alex.mercer@onelink.local',
    profile: {
      name: 'Alex Mercer',
      title: 'Senior AI Engineer & Lead Architect',
      summary: 'Building distributed AI tooling, WebGPU inference engines, and developer platforms.',
      location: 'San Francisco, CA',
      skills: ['TypeScript', 'Rust', 'Python', 'React', 'Node.js', 'Docker'],
      isOpenToWork: true,
      githubUsername: 'alexmercer',
      leetcodeUsername: 'alexmercer',
      socialLinks: {
        linkedin: 'https://linkedin.com/in/alexmercer',
        portfolio: 'https://onelink.dev/u/alexmercer',
      },
    },
    projects: [
      {
        name: 'Neura.js',
        description: 'Browser-native neural network runtime powered by WebGPU.',
        liveLink: 'https://example.com/neura',
        repoLink: 'https://github.com/alexmercer/neura-js',
        tags: ['TypeScript', 'WebGPU', 'React'],
        isFeatured: true,
      },
      {
        name: 'SwiftCache',
        description: 'Memory-safe distributed cache router written in Rust.',
        repoLink: 'https://github.com/alexmercer/swift-cache',
        tags: ['Rust', 'Docker'],
        isFeatured: false,
      },
    ],
    experience: {
      status: 'experience',
      headline: 'Lead Systems Architect | Open Source Maintainer',
      degree: 'B.S. in Computer Science',
      college: 'Stanford University',
      graduationYear: '2018',
      cgpa: '3.9',
      workExperiences: [
        {
          currentRole: 'Open-Source Lead',
          company: 'Vercel',
          startDate: '01/2023',
          currentlyWorking: true,
          experienceType: 'Full-time',
          description: 'Leading edge runtime developer experience and OSS frameworks.',
        },
        {
          currentRole: 'Senior ML Engineer',
          company: 'OpenAI',
          startDate: '03/2020',
          endDate: '12/2022',
          currentlyWorking: false,
          experienceType: 'Full-time',
          description: 'Scaled distributed training and inference pipelines.',
        },
      ],
    },
    github: {
      githubUsername: 'alexmercer',
      bio: 'Systems & AI engineer',
      languages: ['TypeScript', 'Rust', 'Python'],
      repos: [
        { name: 'neura-js', description: 'WebGPU inference engine', language: 'TypeScript', stars: 1840, forks: 120, url: 'https://github.com/alexmercer/neura-js' },
        { name: 'swift-cache', description: 'Rust distributed cache', language: 'Rust', stars: 920, forks: 84, url: 'https://github.com/alexmercer/swift-cache' },
      ],
    },
    leetcode: {
      leetcodeUsername: 'alexmercer',
      totalSolved: 420,
      easySolved: 160,
      mediumSolved: 195,
      hardSolved: 65,
    },
  },
  {
    clerkId: 'dev_priyasharma',
    username: 'priyasharma',
    email: 'priya.sharma@onelink.local',
    profile: {
      name: 'Priya Sharma',
      title: 'Full-Stack Engineer & Cloud Architect',
      summary: 'Crafting resilient Node.js microservices, GraphQL APIs, and accessible React UIs.',
      location: 'Bengaluru, India',
      skills: ['React', 'Node.js', 'PostgreSQL', 'GraphQL', 'AWS', 'Tailwind'],
      isOpenToWork: true,
      githubUsername: 'priyasharma',
      leetcodeUsername: 'priyasharma',
      socialLinks: {
        linkedin: 'https://linkedin.com/in/priyasharma',
      },
    },
    projects: [
      {
        name: 'PulseMetrics',
        description: 'Real-time API observability dashboard with sub-second alerting.',
        liveLink: 'https://example.com/pulse',
        repoLink: 'https://github.com/priyasharma/pulse-metrics',
        tags: ['React', 'Node.js', 'PostgreSQL'],
        isFeatured: true,
      },
    ],
    experience: {
      status: 'experience',
      headline: 'Building scalable fintech APIs',
      degree: 'B.Tech in Information Technology',
      college: 'NIT Surathkal',
      graduationYear: '2021',
      cgpa: '9.1',
      workExperiences: [
        {
          currentRole: 'Software Engineer II',
          company: 'Razorpay',
          startDate: '07/2021',
          currentlyWorking: true,
          experienceType: 'Full-time',
          description: 'Designed high-throughput payment reconciliation services.',
        },
      ],
    },
    github: {
      githubUsername: 'priyasharma',
      bio: 'Full-stack & Cloud',
      languages: ['JavaScript', 'TypeScript', 'Go'],
      repos: [
        { name: 'pulse-metrics', description: 'API observability dashboard', language: 'TypeScript', stars: 340, forks: 45, url: 'https://github.com/priyasharma/pulse-metrics' },
      ],
    },
    leetcode: {
      leetcodeUsername: 'priyasharma',
      totalSolved: 315,
      easySolved: 120,
      mediumSolved: 155,
      hardSolved: 40,
    },
  },
  {
    clerkId: 'dev_marcuschen',
    username: 'marcuschen',
    email: 'marcus.chen@onelink.local',
    profile: {
      name: 'Marcus Chen',
      title: 'Backend & Platform Engineer',
      summary: 'Go, Kubernetes, and high-throughput event streaming systems.',
      location: 'Seattle, WA',
      skills: ['Go', 'Docker', 'Python', 'PostgreSQL', 'AWS'],
      isOpenToWork: false,
      githubUsername: 'marcuschen',
      leetcodeUsername: 'marcuschen',
    },
    projects: [
      {
        name: 'KubeWatch',
        description: 'Lightweight cluster event auditor and Slack notifier in Go.',
        repoLink: 'https://github.com/marcuschen/kubewatch',
        tags: ['Go', 'Docker'],
        isFeatured: true,
      },
    ],
    experience: {
      status: 'fresher',
      headline: 'Distributed Systems Enthusiast',
      degree: 'M.S. in Computer Science',
      college: 'University of Washington',
      graduationYear: '2025',
      cgpa: '3.85',
      workExperiences: [],
    },
    github: {
      githubUsername: 'marcuschen',
      bio: 'Platform & Go',
      languages: ['Go', 'Python'],
      repos: [
        { name: 'kubewatch', description: 'Cluster event auditor', language: 'Go', stars: 512, forks: 61, url: 'https://github.com/marcuschen/kubewatch' },
      ],
    },
    leetcode: {
      leetcodeUsername: 'marcuschen',
      totalSolved: 210,
      easySolved: 95,
      mediumSolved: 92,
      hardSolved: 23,
    },
  },
]

async function seed() {
  await connectDB()
  for (const dev of DEMO_DEVS) {
    const user = await User.findOneAndUpdate(
      { username: dev.username },
      { $setOnInsert: { clerkId: dev.clerkId, username: dev.username, email: dev.email } },
      { returnDocument: 'after', upsert: true }
    )
    await Profile.findOneAndUpdate(
      { userId: user._id },
      { $set: { userId: user._id, ...dev.profile } },
      { upsert: true }
    )
    await Preferences.findOneAndUpdate(
      { userId: user._id },
      { $setOnInsert: { userId: user._id, showContact: true } },
      { upsert: true }
    )
    await Experience.findOneAndUpdate(
      { userId: user._id },
      { $set: { userId: user._id, ...dev.experience } },
      { upsert: true }
    )
    await GitHub.findOneAndUpdate(
      { userId: user._id },
      { $set: { userId: user._id, ...dev.github, lastSynced: new Date() } },
      { upsert: true }
    )
    await LeetCode.findOneAndUpdate(
      { userId: user._id },
      { $set: { userId: user._id, ...dev.leetcode, lastSynced: new Date() } },
      { upsert: true }
    )
    const existingProjects = await Project.countDocuments({ userId: user._id })
    if (existingProjects === 0) {
      await Project.insertMany(
        dev.projects.map((p, idx) => ({ ...p, userId: user._id, order: idx }))
      )
    }
    console.log(`Seeded demo developer: @${dev.username}`)
  }
  await mongoose.disconnect()
  console.log('Seed completed successfully.')
}

seed().catch((err) => {
  console.error('Seed failed:', err)
  process.exit(1)
})
