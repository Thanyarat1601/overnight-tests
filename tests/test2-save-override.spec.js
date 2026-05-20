const { test, expect } = require('@playwright/test')
const { getItemQty, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 2: Save override - manually edited qty wins', async () => {
  const before01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const before02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)

  // Override: DHV02 qty=5 instead of auto-calc 30. DHV01 stays at default qty_use × numoftime = 2.
  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [
      { healId: process.env.TEST_TREATMENT_ID_1, numoftime: 2 }
    ],
    medicineList: [
      { medicien_id: process.env.TEST_MEDICINE_ID_DHV01, medicien_name: 'DHV 01', qty: 2 },
      { medicien_id: process.env.TEST_MEDICINE_ID_DHV02, medicien_name: 'DHV 02', qty: 5 }
    ]
  })
  expect(res.status, 'API status').toBe(1)

  const after01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const after02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)

  expect(before01.quantity - after01.quantity, 'DHV01 -2').toBe(2)
  expect(before02.quantity - after02.quantity, 'DHV02 -5 (overridden)').toBe(5)
})
