/**
 * Test 9: รายการค่ารักษา — ใช้เกินจำนวนที่เหลือ
 * เช็คว่า API ปฏิเสธ + course_list ไม่ถูกแก้ไข
 */
const { test, expect } = require('@playwright/test')
const { getCourseRemain, resetCourseRemain, getCourseBill, ObjectId, connect, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 9: numoftime > remaining - API rejects, no decrement', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)

  // Set this treatment to very low remaining (2) so we can exceed it
  const db = await connect()
  const cb = await getCourseBill(process.env.TEST_COURSE_BILL_ID)
  const idx = cb.course_list.findIndex(c => String(c.heal_id) === process.env.TEST_TREATMENT_ID_1)
  cb.course_list[idx].number_of_time = 2
  await db.collection('course_bills').updateOne(
    { _id: new ObjectId(process.env.TEST_COURSE_BILL_ID) },
    { $set: { course_list: cb.course_list } }
  )

  const before = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(before, 'Setup: remain = 2').toBe(2)

  // ลองใช้ 5 ครั้ง (เหลือแค่ 2)
  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 5 }]
  })

  // คาดว่า API ตอบ status 0 (error)
  expect(res.status, 'API should reject (status 0)').toBe(0)

  // Remaining ต้องไม่เปลี่ยน
  const after = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(after, 'Remain should NOT change').toBe(2)
})
