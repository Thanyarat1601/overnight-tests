/**
 * Test 12: Use course → Payment summary (payment_summary collection) ถูกสร้าง
 */
const { test, expect } = require('@playwright/test')
const { resetCourseRemain, connect, disconnect, ObjectId } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 12: Use course - Payment summary record created', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const db = await connect()

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }]
  })
  expect(res.status, 'API status').toBe(1)

  const cid = process.env.TEST_COURSE_BILL_ID
  // Find the bill we just created
  const bill = await db.collection('bills').findOne({
    $or: [{ usecourse: new ObjectId(cid) }, { usecourse: cid }]
  }, { sort: { _id: -1 } })
  expect(bill, 'Bill exists').not.toBeNull()

  // Find payment_summary that links to this bill
  const payment = await db.collection('payment_summary').findOne({
    $or: [{ bill_id: bill._id }, { bill_id: String(bill._id) }]
  }, { sort: { _id: -1 } })

  expect(payment, 'Payment summary record should exist').not.toBeNull()
})
