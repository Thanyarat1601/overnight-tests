const { test, expect } = require('@playwright/test')
const { getItemQty, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 4: Save with deleted medicine - removed medicine NOT cut', async () => {
  const before01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const before02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)

  // medicineList omits DHV02 → it should NOT be cut even though numoftime=1
  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [
      { healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }
    ],
    medicineList: [
      { medicien_id: process.env.TEST_MEDICINE_ID_DHV01, medicien_name: 'DHV 01', qty: 1 }
      // DHV02 deleted - not in list
    ]
  })
  expect(res.status, 'API status').toBe(1)

  const after01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const after02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)

  expect(before01.quantity - after01.quantity, 'DHV01 -1').toBe(1)
  expect(before02.quantity - after02.quantity, 'DHV02 should NOT change (deleted)').toBe(0)
})
