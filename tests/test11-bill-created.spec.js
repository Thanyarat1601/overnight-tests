/**
 * Test 11: Use course → Bill record (bills collection) ถูกสร้าง
 * verify ว่า bill มี invoice_no, list, ตรงกับการใช้คอร์ส
 */
const { test, expect } = require('@playwright/test')
const { resetCourseRemain, connect, disconnect, ObjectId } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 11: Use course - Bill record created with invoice + items', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const db = await connect()

  // Get current max bill _id (timestamp-based)
  const beforeMax = await db.collection('bills').find({}).sort({ _id: -1 }).limit(1).toArray()
  const beforeMaxId = beforeMax.length ? String(beforeMax[0]._id) : ''

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }]
  })
  expect(res.status, 'API status').toBe(1)

  // New bill should exist with usecourse linking back to our courseBill
  const cid = process.env.TEST_COURSE_BILL_ID
  const newBill = await db.collection('bills').findOne({
    $or: [
      { usecourse: new ObjectId(cid) },
      { usecourse: cid }
    ]
  }, { sort: { _id: -1 } })

  expect(newBill, 'Bill record should exist').not.toBeNull()
  expect(newBill.invoice_no, 'Invoice number should exist').toMatch(/^C\d+/)
  expect(newBill.list, 'Bill list should not be empty').toBeTruthy()
  expect(newBill.list.length, 'Bill should have at least 1 item').toBeGreaterThan(0)
  expect(newBill.hn, 'HN matches test patient').toBe(process.env.TEST_PATIENT_HN)
})
