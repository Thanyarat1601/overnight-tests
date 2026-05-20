// Debug script - print full API response
require('dotenv').config()
const { useCourse } = require('./helpers/use-course-api')
const fs = require('fs')

;(async () => {
  try {
    const res = await useCourse({
      courseBillId: process.env.TEST_COURSE_BILL_ID,
      treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }]
    })
    fs.writeFileSync('debug-response.html', String(res))
    console.log('Wrote response to debug-response.html')
    console.log('First 800 chars:')
    console.log(String(res).slice(0, 800))
  } catch (e) {
    console.error('Error:', e.message)
  }
  process.exit(0)
})()
