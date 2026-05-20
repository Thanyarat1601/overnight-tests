/**
 * API client - login once, then call /course/using endpoints directly.
 * Avoids browser navigation entirely. Maintains session cookies.
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') })
const axios = require('axios')

let _client = null
let _csrfToken = null

function requireEnv(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} not set in .env`)
  return value
}

async function getClient() {
  if (_client) return _client

  const baseURL = requireEnv('APP_URL')
  const jar = []  // simple cookie array

  const client = axios.create({
    baseURL,
    timeout: 30000,
    maxRedirects: 0,
    validateStatus: () => true, // don't throw on 3xx/4xx, we'll handle
    headers: {
      'User-Agent': 'Mozilla/5.0 OvernightTest/1.0',
      'Accept': '*/*'
    }
  })

  // attach cookies + handle Set-Cookie
  client.interceptors.request.use(req => {
    if (jar.length) req.headers.Cookie = jar.join('; ')
    return req
  })
  client.interceptors.response.use(res => {
    const setCookie = res.headers['set-cookie']
    if (setCookie) {
      for (const c of setCookie) {
        const kv = c.split(';')[0]
        const name = kv.split('=')[0]
        // remove existing same-name cookie
        const idx = jar.findIndex(j => j.startsWith(name + '='))
        if (idx >= 0) jar.splice(idx, 1)
        jar.push(kv)
      }
    }
    return res
  })

  // 1) GET /login → grab CSRF
  let res = await client.get('/login')
  const csrfMatch = res.data.match(/name="_token" value="([^"]+)"/)
  if (!csrfMatch) throw new Error('Cannot find CSRF token on /login')
  _csrfToken = csrfMatch[1]

  // 2) POST /verify/verify_email (AJAX login pre-check)
  const username = requireEnv('LOGIN_USER')
  const password = requireEnv('LOGIN_PASS')

  const verifyRes = await client.post('/verify/verify_email',
    new URLSearchParams({
      username, password,
      _token: _csrfToken,
      date: new Date().toISOString()
    }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'X-Requested-With': 'XMLHttpRequest' } }
  )
  if (verifyRes.data.code !== 'skip_login') {
    throw new Error('Login requires OTP (verify_email != skip_login). Got: ' + JSON.stringify(verifyRes.data))
  }

  // 3) POST /login (the actual form submit)
  const loginRes = await client.post('/login',
    new URLSearchParams({ email: username, password, _token: _csrfToken }).toString(),
    { headers: { 'Content-Type': 'application/x-www-form-urlencoded' } }
  )

  // 302 redirect = success
  if (loginRes.status !== 302 && loginRes.status !== 200) {
    throw new Error('Login failed. Status: ' + loginRes.status)
  }

  // Follow the redirect to land on home page (sets more session cookies)
  if (loginRes.status === 302 && loginRes.headers.location) {
    await client.get(loginRes.headers.location.replace(baseURL, ''))
  }

  _client = client
  return client
}

function getCsrf() {
  return _csrfToken
}

module.exports = { getClient, getCsrf }
