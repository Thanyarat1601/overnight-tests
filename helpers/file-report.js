/**
 * Save overnight test report as a plain-text file (no email/external send)
 * Reads reports/last-run.json (Playwright JSON reporter output)
 * Writes reports/report-YYYY-MM-DD.txt
 *
 * Usage: node helpers/file-report.js
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') })
const fs = require('fs')
const path = require('path')

const REPORT_PATH = path.join(__dirname, '..', 'reports', 'last-run.json')
const REPORTS_DIR = path.join(__dirname, '..', 'reports')

function fmtDate(d) {
  return new Date(d).toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })
}

function dateStamp() {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${dd}`
}

function walkSuites(suite, fn) {
  for (const t of suite.specs || []) {
    for (const test of t.tests || []) {
      fn({ title: t.title }, test.results || [])
    }
  }
  for (const sub of suite.suites || []) walkSuites(sub, fn)
}

function buildReport() {
  if (!fs.existsSync(REPORT_PATH)) {
    return 'ERROR: no report file found at ' + REPORT_PATH + '\n'
  }
  const data = JSON.parse(fs.readFileSync(REPORT_PATH, 'utf-8'))
  const stats = data.stats || {}
  const passed = stats.expected || 0
  const failed = (stats.unexpected || 0) + (stats.flaky || 0)
  const total = passed + failed
  const status = failed === 0 ? 'PASS' : 'FAIL'

  let lines = []
  lines.push('========================================================')
  lines.push('  Overnight Test - Use Course Modal')
  lines.push('========================================================')
  lines.push('Run:      ' + fmtDate(stats.startTime))
  lines.push('Duration: ' + Math.round((stats.duration || 0) / 1000) + 's')
  lines.push('Result:   ' + status + ' (' + passed + '/' + total + ' passed)')
  lines.push('')
  lines.push('---- Tests ----')

  for (const suite of data.suites || []) {
    walkSuites(suite, (test, results) => {
      const r = results[results.length - 1]
      if (r && (r.status === 'passed' || r.status === 'expected')) {
        lines.push('  [PASS] ' + test.title)
      } else if (r) {
        lines.push('  [FAIL] ' + test.title)
        if (r.error?.message) {
          const msg = r.error.message.split('\n')[0].slice(0, 400)
          lines.push('         -> ' + msg)
        }
      } else {
        lines.push('  [????] ' + test.title)
      }
    })
  }

  lines.push('')
  lines.push('Reports/screenshots: ' + REPORTS_DIR)
  lines.push('========================================================')
  lines.push('')

  return lines.join('\n')
}

const report = buildReport()
const outPath = path.join(REPORTS_DIR, 'report-' + dateStamp() + '.txt')

// Ensure reports dir exists
if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR, { recursive: true })

fs.writeFileSync(outPath, report, 'utf-8')

// Also print to stdout (so the runner log captures it)
console.log(report)
console.log('Saved to: ' + outPath)
