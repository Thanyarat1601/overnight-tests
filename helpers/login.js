/**
 * Login helper for DoctorEase
 * Login flow: #login-submit triggers AJAX → /verify/verify_email
 *   - if user.verify_email === 1: OTP modal opens (NOT supported in tests)
 *   - else: form auto-submits via $("#form_login").submit()
 */
async function login(page) {
  const baseURL = process.env.APP_URL
  const username = process.env.LOGIN_USER
  const password = process.env.LOGIN_PASS
  if (!baseURL) throw new Error('APP_URL not set in .env')
  if (!username) throw new Error('LOGIN_USER not set in .env')
  if (!password) throw new Error('LOGIN_PASS not set in .env')

  await page.goto(baseURL + '/login', { waitUntil: 'domcontentloaded' })

  await page.fill('input[name="email"]', username)
  await page.fill('input[name="password"]', password)

  // Click + wait for navigation triggered by form.submit() in success callback
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }).catch(() => {}),
    page.click('#login-submit')
  ])

  // Wait a bit more for AJAX + form submit chain
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {})

  const url = page.url()
  if (url.includes('/login')) {
    // Check if OTP modal opened (means verify_email=1)
    const otpVisible = await page.locator('#verifyEmailModal.in, #email_otp_verify:visible').count()
    if (otpVisible > 0) {
      throw new Error('Login requires OTP - set users.verify_email=0 to skip')
    }
    // Check error message
    const errMsg = await page.locator('#alert_required').textContent().catch(() => '')
    throw new Error('Login failed: ' + (errMsg || 'unknown reason') + ' URL: ' + url)
  }
}

module.exports = { login }
