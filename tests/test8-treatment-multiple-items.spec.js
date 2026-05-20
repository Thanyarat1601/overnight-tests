/**
 * Test 8: รายการค่ารักษา — ใช้หลาย treatments พร้อมกันในการ save ครั้งเดียว
 * เช็คว่าทุก treatment ที่เลือกถูก decrement ตาม numoftime ของตัวเอง
 */
const { test, expect } = require('@playwright/test')
const { getCourseRemain, resetCourseRemain, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 8: Multiple treatments at once - each decrements independently', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const before1 = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  const before2 = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_2)

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [
      { healId: process.env.TEST_TREATMENT_ID_1, numoftime: 2 },
      { healId: process.env.TEST_TREATMENT_ID_2, numoftime: 3 }
    ]
  })
  expect(res.status, 'API status').toBe(1)

  const after1 = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  const after2 = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_2)

  expect(before1 - after1, 'Treatment 1 should decrease by 2').toBe(2)
  expect(before2 - after2, 'Treatment 2 should decrease by 3').toBe(3)
})
