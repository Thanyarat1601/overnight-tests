/**
 * Test 7: รายการค่ารักษา — ใช้ treatment เดียว แต่หลายครั้ง (numoftime > 1)
 * เช็คว่า number_of_time ลดลงตามจำนวนครั้ง
 */
const { test, expect } = require('@playwright/test')
const { getCourseRemain, resetCourseRemain, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 7: Treatment numoftime=5 - course_list decrements by 5', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const before = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(before, 'Initial remain').toBeGreaterThanOrEqual(5)

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 5 }]
  })
  expect(res.status, 'API status').toBe(1)

  const after = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(before - after, 'Remain should decrease by 5').toBe(5)
})
