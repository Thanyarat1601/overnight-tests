/**
 * Test 15: Use course → CourseBill.number_of_time_total อัพเดตถูกต้อง
 * (= sum ของทุก course_list[].number_of_time)
 */
const { test, expect } = require('@playwright/test')
const { resetCourseRemain, connect, disconnect, ObjectId } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 15: number_of_time_total reflects sum of course_list', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const db = await connect()

  const cid = process.env.TEST_COURSE_BILL_ID
  const before = await db.collection('course_bills').findOne({ _id: new ObjectId(cid) })
  const beforeTotal = before.number_of_time_total
  const beforeSum = before.course_list.reduce((s, c) => s + (c.number_of_time || 0), 0)
  expect(beforeTotal, 'Initial total = sum').toBe(beforeSum)

  // ใช้ 3 ครั้งจาก treatment 1
  const res = await useCourse({
    courseBillId: cid,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 3 }]
  })
  expect(res.status, 'API status').toBe(1)

  const after = await db.collection('course_bills').findOne({ _id: new ObjectId(cid) })
  const afterTotal = after.number_of_time_total
  const afterSum = after.course_list.reduce((s, c) => s + (c.number_of_time || 0), 0)

  expect(afterTotal, 'After total = after sum').toBe(afterSum)
  expect(beforeTotal - afterTotal, 'Total decreased by 3').toBe(3)
})
