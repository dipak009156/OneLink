require('dotenv').config()
process.env.NODE_ENV = 'test'
process.env.LOCAL_DB_URL = 'mongodb://127.0.0.1:27017/onelink_e2e_test'

const assert = require('node:assert/strict')
const http = require('node:http')
const path = require('node:path')
const { spawn } = require('node:child_process')
const mongoose = require('mongoose')
const puppeteer = require('puppeteer-core')

const app = require('../app')
const { connectDB } = require('../utils/db.conn')
const { resolveBrowserExecutable } = require('../services/pdfGenerator')
const User = require('../models/User')
const Profile = require('../models/Profile')
const Preferences = require('../models/Preferences')
const Project = require('../models/Project')
const Experience = require('../models/Experience')
const GitHub = require('../models/GitHub')
const LeetCode = require('../models/LeetCode')

const FRONTEND_PORT = 5183

async function waitForUrl(url, timeoutMs = 20000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  throw new Error(`Timed out waiting for ${url}`)
}

async function seedTestDb() {
  const user = await User.create({
    clerkId: 'clerk_alexmercer',
    username: 'alexmercer',
    email: 'alex.mercer@onelink.local',
  })
  await Profile.create({
    userId: user._id,
    name: 'Alex Mercer',
    title: 'Senior AI Engineer',
    summary: 'Building AI systems and developer tooling.',
    location: 'San Francisco, CA',
    skills: ['TypeScript', 'React', 'Rust', 'Node.js', 'Docker'],
    isOpenToWork: true,
    githubUsername: 'alexmercer',
    leetcodeUsername: 'alexmercer',
  })
  await Preferences.create({ userId: user._id, showContact: true })
  await Experience.create({
    userId: user._id,
    status: 'experience',
    headline: 'Systems Architect',
    college: 'Stanford University',
    degree: 'B.S. Computer Science',
    graduationYear: '2018',
    workExperiences: [
      {
        currentRole: 'Open-Source Lead',
        company: 'Vercel',
        startDate: '01/2023',
        currentlyWorking: true,
        experienceType: 'Full-time',
        description: 'Leading developer frameworks.',
      },
    ],
  })
  await GitHub.create({
    userId: user._id,
    githubUsername: 'alexmercer',
    languages: ['TypeScript', 'Rust'],
    repos: [
      { name: 'neura-js', description: 'WebGPU engine', language: 'TypeScript', stars: 1840, forks: 120, url: 'https://github.com' },
    ],
  })
  await LeetCode.create({
    userId: user._id,
    leetcodeUsername: 'alexmercer',
    totalSolved: 420,
    easySolved: 160,
    mediumSolved: 195,
    hardSolved: 65,
  })
  await Project.create({
    userId: user._id,
    name: 'Neura.js',
    description: 'Browser ML runtime',
    tags: ['TypeScript', 'WebGPU'],
    isFeatured: true,
  })
}

async function run() {
  const executablePath = resolveBrowserExecutable()
  if (!executablePath) {
    console.log('SKIPPED: No Chrome/Edge executable found on host.')
    process.exit(0)
  }

  let backendServer
  let viteProc
  let browser

  try {
    await connectDB()
    await mongoose.connection.dropDatabase()
    await seedTestDb()

    backendServer = http.createServer(app)
    await new Promise((resolve) => backendServer.listen(0, '127.0.0.1', resolve))
    const backendPort = backendServer.address().port
    const backendUrl = `http://127.0.0.1:${backendPort}`
    console.log(`[E2E] Backend listening on ${backendUrl}`)

    const frontendDir = path.resolve(__dirname, '../../frontend')
    const viteBin = path.join(frontendDir, 'node_modules', 'vite', 'bin', 'vite.js')
    viteProc = spawn(process.execPath, [viteBin, '--host', '127.0.0.1', '--port', String(FRONTEND_PORT), '--strictPort'], {
      cwd: frontendDir,
      env: {
        ...process.env,
        VITE_API_URL: backendUrl,
        ...(process.env.CLERK_PUBLISHABLE_KEY ? { VITE_CLERK_PUBLISHABLE_KEY: process.env.CLERK_PUBLISHABLE_KEY } : {}),
      },
      stdio: 'pipe',
    })
    viteProc.stderr.on('data', (chunk) => console.error('[Vite stderr]', chunk.toString().trim()))

    const frontendUrl = `http://127.0.0.1:${FRONTEND_PORT}`
    await waitForUrl(frontendUrl)
    console.log(`[E2E] Frontend listening on ${frontendUrl}`)

    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    })

    const page = await browser.newPage()
    await page.setViewport({ width: 1280, height: 800 })

    const consoleErrors = []
    const pageErrors = []
    const serverErrors = []

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(err.message))
    page.on('response', (res) => {
      if (res.status() >= 500) {
        serverErrors.push(`${res.status()} ${res.url()}`)
      }
    })

    // 1. Landing Page + Dark Mode Toggle + Filter
    await page.goto(`${frontendUrl}/`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('a[href="/u/alexmercer"]')

    const initialDark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    await page.click('button[aria-label="Toggle Dark Mode"]')
    const toggledDark = await page.evaluate(() => document.documentElement.classList.contains('dark'))
    assert.equal(toggledDark, !initialDark, 'Dark mode class should toggle on <html>')
    await page.click('button[aria-label="Toggle Dark Mode"]')

    await page.type('input[aria-label="Search developers"]', 'Alex')
    const alexVisibleAfterSearch = await page.evaluate(() => document.body.innerText.includes('Alex Mercer'))
    assert.equal(alexVisibleAfterSearch, true)
    console.log('✔ [1/6] Landing page, search filter, and dark mode toggle passed')

    // 2. Demo Profile
    await page.goto(`${frontendUrl}/demo`, { waitUntil: 'networkidle0' })
    const demoText = await page.evaluate(() => document.body.innerText)
    assert.ok(demoText.includes('Alex Mercer'))
    assert.ok(demoText.includes('Nebula Protocol'))
    assert.ok(demoText.includes('Stanford University'))
    console.log('✔ [2/6] Demo profile page passed')

    // 3. Explore Page + Chip Filter + Clear
    await page.goto(`${frontendUrl}/explore`, { waitUntil: 'networkidle0' })
    await page.waitForSelector('a[href="/u/alexmercer"]')
    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'TypeScript')
      btn.click()
    })
    await page.waitForFunction(() => window.location.search.includes('q=TypeScript'))
    await page.waitForSelector('a[href="/u/alexmercer"]')

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => b.textContent.trim() === 'All')
      btn.click()
    })
    await page.waitForFunction(() => window.location.search === '')
    console.log('✔ [3/6] Explore page search & filter chips passed')

    // 4. Public Profile
    await page.goto(`${frontendUrl}/u/alexmercer`, { waitUntil: 'networkidle0' })
    const profileText = await page.evaluate(() => document.body.innerText)
    assert.ok(profileText.includes('Alex Mercer'))
    assert.ok(profileText.includes('Neura.js'))
    assert.ok(profileText.includes('Download Resume'))
    assert.ok(profileText.includes('Preview Resume'))
    console.log('✔ [4/6] Public profile page passed')

    // 5. Protected /dashboard redirects unauthenticated visitor to /
    await page.goto(`${frontendUrl}/dashboard`, { waitUntil: 'networkidle0' })
    await page.waitForFunction(() => window.location.pathname === '/')
    console.log('✔ [5/6] Protected /dashboard redirects unauthenticated users cleanly')

    // 6. 404 Page
    await page.goto(`${frontendUrl}/does-not-exist-xyz`, { waitUntil: 'networkidle0' })
    const notFoundText = await page.evaluate(() => document.body.innerText)
    assert.ok(notFoundText.includes('Page not found'))
    console.log('✔ [6/6] 404 Not Found page passed')

    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`)
    assert.deepEqual(pageErrors, [], `Unexpected page errors: ${pageErrors.join('; ')}`)
    assert.deepEqual(serverErrors, [], `Unexpected 5xx responses: ${serverErrors.join('; ')}`)
    console.log('\nALL 6 BROWSER E2E CHECKS PASSED WITH ZERO CONSOLE/PAGE/5XX ERRORS!')
  } finally {
    if (browser) await browser.close()
    if (viteProc) viteProc.kill()
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase()
      await mongoose.disconnect()
    }
    if (backendServer) await new Promise((resolve) => backendServer.close(resolve))
  }
}

run().catch((err) => {
  console.error('E2E Browser Test Failed:', err)
  process.exit(1)
})
