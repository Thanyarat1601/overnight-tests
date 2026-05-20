/**
 * Test 6: รายการค่ารักษา — ใช้ treatment 1 ครั้ง
 * ตรวจว่า course_list[].number_of_time ลดลงตามจำนวนครั้งที่ใช้
 */
const { test, expect } = require('@playwright/test')
const { getCourseRemain, resetCourseRemain, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 6: Single treatment - course_list decrements by numoftime', async () => {
  // Reset course remain ก่อน
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const before = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(before, 'Initial remain').toBeGreaterThan(0)

  // ใช้ 1 ครั้ง
  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }]
  })
  expect(res.status, 'API status').toBe(1)

  const after = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(before - after, 'Remain should decrease by 1').toBe(1)
})
