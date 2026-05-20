const { test, expect } = require('@playwright/test')
const { getItemQty, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 3: Save with added medicine - extra medicine cut', async () => {
  const before01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const before02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)
  const beforeExtra = await getItemQty(process.env.TEST_MEDICINE_ID_EXTRA)

  // numoftime=1 → DHV01=1, DHV02=15. Plus an extra medicine added with qty=10
  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [
      { healId: process.env.TEST_TREATMENT_ID_1, numoftime: 1 }
    ],
    medicineList: [
      { medicien_id: process.env.TEST_MEDICINE_ID_DHV01, medicien_name: 'DHV 01', qty: 1 },
      { medicien_id: process.env.TEST_MEDICINE_ID_DHV02, medicien_name: 'DHV 02', qty: 15 },
      { medicien_id: process.env.TEST_MEDICINE_ID_EXTRA, medicien_name: 'Extra Med', qty: 10 }
    ]
  })
  expect(res.status, 'API status').toBe(1)

  const after01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const after02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)
  const afterExtra = await getItemQty(process.env.TEST_MEDICINE_ID_EXTRA)

  expect(before01.quantity - after01.quantity, 'DHV01 -1').toBe(1)
  expect(before02.quantity - after02.quantity, 'DHV02 -15').toBe(15)
  expect(beforeExtra.quantity - afterExtra.quantity, 'Extra med -10').toBe(10)
})
