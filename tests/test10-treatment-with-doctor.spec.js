/**
 * Test 10: รายการค่ารักษา — ใช้ treatment พร้อมระบุแพทย์ (data_df)
 * เช็คว่า doctor fee bill ถูกสร้าง + course_list ลดถูกต้อง
 */
const { test, expect } = require('@playwright/test')
const { getCourseRemain, resetCourseRemain, connect, disconnect, ObjectId } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 10: Treatment with doctor_df assignment - bill created', async () => {
  await resetCourseRemain(process.env.TEST_COURSE_BILL_ID)
  const db = await connect()
  const before = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)

  // Find a doctor to assign
  const doctor = await db.collection('officers').findOne({})
  const doctorCode = doctor ? doctor.officer_code : 'DRTEST'
  const doctorName = doctor ? doctor.officer_name_th : 'Test Doctor'

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [{ healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }],
    dataDf: [{
      heal_id: process.env.TEST_TREATMENT_ID_1,
      code: doctorCode,
      name: doctorName,
      df: 100,
      amount: 1
    }]
  })
  expect(res.status, 'API status').toBe(1)

  const after = await getCourseRemain(process.env.TEST_COURSE_BILL_ID, process.env.TEST_TREATMENT_ID_1)
  expect(before - after, 'Remain should decrease by 1').toBe(1)

  // Verify a doctorbill record was created for this course use
  // course.course_id may be stored as ObjectId or string - try both
  const cid = process.env.TEST_COURSE_BILL_ID
  const doctorBill = await db.collection('doctorbills').findOne({
    $or: [
      { 'course.course_id': cid },
      { 'course.course_id': new ObjectId(cid) }
    ]
  }, { sort: { _id: -1 } })
  expect(doctorBill, 'Doctor bill record should exist').not.toBeNull()
})
