process.env.NODE_ENV = 'test'
process.env.LOCAL_DB_URL = process.env.LOCAL_DB_URL || 'mongodb://127.0.0.1:27017/onelink_test'
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test_cloud'
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test_key'
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test_secret'

const { describe, it, before, after, mock } = require('node:test')
const assert = require('node:assert/strict')
const http = require('node:http')
const mongoose = require('mongoose')
const axios = require('axios')

// Test-only stubs for external Clerk & Cloudinary SDKs so integration tests run offline
const clerkExpress = require('@clerk/express')
clerkExpress.clerkMiddleware = () => (req, res, next) => {
  const authHeader = req.headers.authorization || ''
  const match = authHeader.match(/^Bearer\s+([^\s]+)$/i)
  const userId = match ? match[1] : null
  req.auth = () => ({ userId, sessionId: userId ? `sess_${userId}` : null })
  next()
}
clerkExpress.requireAuth = () => (req, res, next) => {
  const authState = typeof req.auth === 'function' ? req.auth() : null
  if (!authState?.userId) {
    return res.status(401).json({ message: 'Unauthorized' })
  }
  next()
}

const cloudinaryConfig = require('../utils/cloudinary.config')
cloudinaryConfig.upload.single = () => (req, res, next) => {
  req.file = { path: 'https://res.cloudinary.com/test_cloud/image/upload/v1/onelink_avatars/avatar.png' }
  next()
}

const app = require('../app')
const { connectDB } = require('../utils/db.conn')
const { resolveBrowserExecutable } = require('../services/pdfGenerator')
const { startKeepAlive } = require('../utils/keepAlive')

let server
let baseUrl
const authToken = 'clerk_test_user_1'
let createdProjectId

async function request(method, reqPath, { body, headers = {} } = {}) {
  const url = `${baseUrl}${reqPath}`
  const opts = { method, headers: { ...headers } }

  if (body !== undefined) {
    if (Buffer.isBuffer(body) || typeof body === 'string') {
      opts.body = body
    } else {
      opts.headers['Content-Type'] = 'application/json'
      opts.body = JSON.stringify(body)
    }
  }

  const res = await fetch(url, opts)
  const contentType = res.headers.get('content-type') || ''
  let data
  if (contentType.includes('application/json')) {
    data = await res.json()
  } else if (contentType.includes('application/pdf')) {
    data = Buffer.from(await res.arrayBuffer())
  } else {
    data = await res.text()
  }
  return { status: res.status, headers: res.headers, data }
}

describe('OneLink End-to-End API Integration Tests', () => {
  before(async () => {
    await connectDB()
    await mongoose.connection.dropDatabase()
    server = http.createServer(app)
    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
    const addr = server.address()
    baseUrl = `http://127.0.0.1:${addr.port}`
  })

  after(async () => {
    await mongoose.connection.dropDatabase()
    await mongoose.disconnect()
    if (server) await new Promise((resolve) => server.close(resolve))
  })

  it('GET /api/health reports connected DB', async () => {
    const res = await request('GET', '/api/health')
    assert.equal(res.status, 200)
    assert.equal(res.data.status, 'ok')
    assert.equal(res.data.db.connected, true)
  })

  it('rejects unauthenticated requests to protected endpoints with 401', async () => {
    const res = await request('GET', '/api/users/me')
    assert.equal(res.status, 401)
  })

  it('POST /api/users/sync and GET /api/users/me create and return user', async () => {
    const syncRes = await request('POST', '/api/users/sync', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { username: 'testdev', email: 'testdev@onelink.local' },
    })
    assert.equal(syncRes.status, 201)
    assert.equal(syncRes.data.user.username, 'testdev')

    const meRes = await request('GET', '/api/users/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    assert.equal(meRes.status, 200)
    assert.equal(meRes.data.user.username, 'testdev')
  })

  it('POST /api/users/profile updates profile fields and skills', async () => {
    const res = await request('POST', '/api/users/profile', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: {
        name: 'Test Developer',
        title: 'Full-Stack Engineer',
        summary: 'Building reliable web applications.',
        location: 'Remote',
        skills: ['React', 'Node.js', 'MongoDB', 'Docker', 'TypeScript'],
        isOpenToWork: true,
        socialLinks: { linkedin: 'https://linkedin.com/in/testdev' },
      },
    })
    assert.equal(res.status, 200)
    assert.equal(res.data.profile.name, 'Test Developer')
    assert.equal(res.data.profile.skills.length, 5)
    assert.equal(res.data.profile.isOpenToWork, true)
  })

  it('POST /api/users/profile-picture updates user avatar URL', async () => {
    const res = await request('POST', '/api/users/profile-picture', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    assert.equal(res.status, 200)
    assert.ok(res.data.profilePicture.includes('cloudinary.com'))
  })

  it('POST /api/platform/connect/github and leetcode sync stats via platform controllers', async () => {
    const getStub = mock.method(axios, 'get', async (url) => {
      if (url.endsWith('/repos?per_page=100&sort=updated')) {
        return {
          data: [
            { name: 'hello-world', description: 'Sample repo', language: 'JavaScript', stargazers_count: 10, forks_count: 2, html_url: 'https://github.com/octocat/hello-world' },
          ],
        }
      }
      return { data: { bio: 'Octocat bio' } }
    })
    const postStub = mock.method(axios, 'post', async () => ({
      data: {
        data: {
          matchedUser: {
            submitStatsGlobal: {
              acSubmissionNum: [
                { difficulty: 'All', count: 120 },
                { difficulty: 'Easy', count: 60 },
                { difficulty: 'Medium', count: 45 },
                { difficulty: 'Hard', count: 15 },
              ],
            },
          },
        },
      },
    }))

    try {
      const ghRes = await request('POST', '/api/platform/connect/github', {
        headers: { Authorization: `Bearer ${authToken}` },
        body: { githubUsername: 'octocat' },
      })
      assert.equal(ghRes.status, 200)
      assert.equal(ghRes.data.github.repos.length, 1)

      const lcRes = await request('POST', '/api/platform/connect/leetcode', {
        headers: { Authorization: `Bearer ${authToken}` },
        body: { leetcodeUsername: 'octocat' },
      })
      assert.equal(lcRes.status, 200)
      assert.equal(lcRes.data.leetcode.totalSolved, 120)
    } finally {
      getStub.mock.restore()
      postStub.mock.restore()
    }
  })

  it('Projects CRUD validates inputs and persists create/read/update/delete', async () => {
    const badCreate = await request('POST', '/api/projects', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: '   ' },
    })
    assert.equal(badCreate.status, 400)

    const createRes = await request('POST', '/api/projects', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: {
        name: 'OneLink Audit Suite',
        description: 'Automated testing harness',
        tags: ['Node.js', 'MongoDB'],
        isFeatured: true,
      },
    })
    assert.equal(createRes.status, 201)
    createdProjectId = createRes.data.project._id

    const listRes = await request('GET', '/api/projects', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    assert.equal(listRes.status, 200)
    assert.equal(listRes.data.projects.length, 1)

    const updateRes = await request('PUT', `/api/projects/${createdProjectId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: 'OneLink Audit Pro', isFeatured: false },
    })
    assert.equal(updateRes.status, 200)
    assert.equal(updateRes.data.project.name, 'OneLink Audit Pro')
    assert.equal(updateRes.data.project.isFeatured, false)

    const badIdRes = await request('PUT', '/api/projects/not-an-object-id', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { name: 'Test' },
    })
    assert.equal(badIdRes.status, 400)

    const delRes = await request('DELETE', `/api/projects/${createdProjectId}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    assert.equal(delRes.status, 200)
  })

  it('Experience GET and POST save education and workExperiences', async () => {
    const saveRes = await request('POST', '/api/experience', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: {
        status: 'experience',
        headline: 'Senior Engineer',
        college: 'MIT',
        degree: 'B.S. CS',
        graduationYear: '2022',
        workExperiences: [
          {
            currentRole: 'Backend Engineer',
            company: 'Acme Corp',
            experienceType: 'Full-time',
            startDate: '06/2022',
            currentlyWorking: true,
            description: 'Built APIs.',
          },
        ],
      },
    })
    assert.equal(saveRes.status, 200)
    assert.equal(saveRes.data.experience.workExperiences.length, 1)

    const getRes = await request('GET', '/api/experience', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    assert.equal(getRes.status, 200)
    assert.equal(getRes.data.experience.college, 'MIT')
  })

  it('Public profile increments views and Explore searches across all skills', async () => {
    const pubRes = await request('GET', '/api/users/u/testdev')
    assert.equal(pubRes.status, 200)
    assert.equal(pubRes.data.profile.views, 1)

    const exploreRes = await request('GET', '/api/users/explore?q=typescript')
    assert.equal(exploreRes.status, 200)
    assert.equal(exploreRes.data.length, 1)
    assert.equal(exploreRes.data[0].username, 'testdev')
  })

  it('Resume HTML preview renders user data cleanly', async () => {
    const res = await request('GET', '/api/resume/preview/testdev')
    assert.equal(res.status, 200)
    assert.ok(res.data.includes('Test Developer'))
    assert.ok(res.data.includes('Backend Engineer'))
    assert.ok(res.data.includes('MIT'))

    const missingRes = await request('GET', '/api/resume/preview/doesnotexist999')
    assert.equal(missingRes.status, 404)
  })

  it('Resume PDF download generates valid PDF when browser executable is available', async (t) => {
    if (!resolveBrowserExecutable()) {
      t.skip('No Chrome/Edge executable found on host')
      return
    }
    const res = await request('GET', '/api/resume/download/testdev')
    assert.equal(res.status, 200)
    assert.ok(Buffer.isBuffer(res.data))
    assert.ok(res.data.subarray(0, 4).toString() === '%PDF')
  })

  it('Settings preferences and username validation/update work', async () => {
    const prefsRes = await request('POST', '/api/settings/preferences', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { showContact: true, showRepos: true },
    })
    assert.equal(prefsRes.status, 200)
    assert.equal(prefsRes.data.preferences.showContact, true)

    const invalidUname = await request('PUT', '/api/settings/username', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { username: 'bad username!' },
    })
    assert.equal(invalidUname.status, 400)

    const validUname = await request('PUT', '/api/settings/username', {
      headers: { Authorization: `Bearer ${authToken}` },
      body: { username: 'testdev_updated' },
    })
    assert.equal(validUname.status, 200)
    assert.equal(validUname.data.username, 'testdev_updated')
  })

  it('startKeepAlive stays disabled without URL and starts timer when enabled', () => {
    delete process.env.KEEP_ALIVE_URL
    delete process.env.RENDER_EXTERNAL_URL
    delete process.env.ENABLE_KEEP_ALIVE
    assert.equal(startKeepAlive(), null)

    process.env.ENABLE_KEEP_ALIVE = 'true'
    process.env.KEEP_ALIVE_URL = baseUrl
    const timer = startKeepAlive()
    assert.ok(timer)
    clearInterval(timer)
    delete process.env.ENABLE_KEEP_ALIVE
    delete process.env.KEEP_ALIVE_URL
  })

  it('DELETE /api/settings/account deletes user and all related records', async () => {
    const delRes = await request('DELETE', '/api/settings/account', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
    assert.equal(delRes.status, 200)

    const pubRes = await request('GET', '/api/users/u/testdev_updated')
    assert.equal(pubRes.status, 404)
  })
})
