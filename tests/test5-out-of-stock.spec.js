const { test, expect } = require('@playwright/test')
const { getItemQty, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 5: Save with qty > stock - error returned, DB unchanged', async () => {
  const before01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [
      { healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }
    ],
    medicineList: [
      { medicien_id: process.env.TEST_MEDICINE_ID_DHV01, medicien_name: 'DHV 01', qty: 999999 }
    ]
  })

  // Expect status 0 with NotCutStock error
  expect(res.status, 'API status should be 0 on stock error').toBe(0)
  expect(res.error, 'Error code should be NotCutStock').toBe('NotCutStock')

  // DB should be unchanged
  const after01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  expect(before01.quantity, 'DHV01 quantity must NOT change').toBe(after01.quantity)
})
