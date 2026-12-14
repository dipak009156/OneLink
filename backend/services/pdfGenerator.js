const fs = require('fs')
const os = require('os')
const path = require('path')
const puppeteer = require('puppeteer-core')

const CANDIDATE_BROWSER_PATHS = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  process.env.CHROME_PATH,
  // Windows Chrome / Edge
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  // Linux Chrome / Chromium
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  // macOS Chrome / Edge
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
].filter(Boolean)

function resolveCachedPuppeteerChrome() {
  const cacheDirs = [
    process.env.PUPPETEER_CACHE_DIR,
    path.join(os.homedir(), '.cache', 'puppeteer', 'chrome'),
    '/opt/render/.cache/puppeteer/chrome',
  ].filter(Boolean)

  for (const dir of cacheDirs) {
    if (!fs.existsSync(dir)) continue
    try {
      const entries = fs.readdirSync(dir).sort().reverse()
      for (const entry of entries) {
        const linuxBin = path.join(dir, entry, 'chrome-linux64', 'chrome')
        if (fs.existsSync(linuxBin)) return linuxBin
      }
    } catch {
      // ignore unreadable cache dir
    }
  }
  return null
}

function resolveBrowserExecutable() {
  for (const candidate of CANDIDATE_BROWSER_PATHS) {
    if (fs.existsSync(candidate)) {
      return candidate
    }
  }
  return resolveCachedPuppeteerChrome()
}

/**
 * Generates a PDF buffer from an HTML string.
 * @param {string} html - Fully rendered HTML string
 * @returns {Promise<Buffer>} PDF buffer
 */
const generatePdf = async (html) => {
  let browser = null
  try {
    const executablePath = resolveBrowserExecutable()
    if (!executablePath) {
      const err = new Error(
        'No Chromium/Chrome executable found for PDF generation. Set PUPPETEER_EXECUTABLE_PATH or use the HTML resume preview.'
      )
      err.status = 503
      throw err
    }

    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--font-render-hinting=none'],
    })

    const page = await browser.newPage()
    // Use domcontentloaded + bounded font settle so offline/blocked Google Fonts cannot hang PDF generation
    await page.setContent(html, { waitUntil: 'domcontentloaded', timeout: 10000 })
    await page.evaluate(() => Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]))

    await page.addStyleTag({ content: 'body { -webkit-print-color-adjust: exact; }' })

    const pdfBuffer = await page.pdf({
      format: 'A4',
      printBackground: true,
      margin: { top: 0, right: 0, bottom: 0, left: 0 },
      preferCSSPageSize: true,
    })

    return Buffer.from(pdfBuffer)
  } finally {
    if (browser) {
      await browser.close()
    }
  }
}

module.exports = { generatePdf, resolveBrowserExecutable }
