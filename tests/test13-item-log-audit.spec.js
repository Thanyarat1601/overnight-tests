/**
 * Test 13: Use course → ItemLog (audit trail) ถูกสร้างทุกการตัดสต๊อก
 */
const { test, expect } = require('@playwright/test')
const { resetCourseRemain, connect, disconnect, ObjectId } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 13: Use course - ItemLogV2 audit entry created for each cut', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const db = await connect()

  const filter = { from: 'create_course_bill' }
  const beforeCount = await db.collection('itemLogV2').countDocuments(filter)

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }]
  })
  expect(res.status, 'API status').toBe(1)

  const afterCount = await db.collection('itemLogV2').countDocuments(filter)

  // Should have at least 1 new audit log row (DHV01 was cut)
  expect(afterCount - beforeCount, 'New audit log entries').toBeGreaterThan(0)

  // Verify recent log content has amount field
  const recentLog = await db.collection('itemLogV2').findOne(filter, { sort: { _id: -1 } })
  expect(recentLog, 'Recent log exists').not.toBeNull()
  expect(recentLog.amount, 'Amount field exists').toBeDefined()
})
