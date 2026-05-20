const { test, expect } = require('@playwright/test')
const { getItemQty, disconnect } = require('../helpers/mongo')
const { useCourse } = require('../helpers/use-course-api')

test.afterAll(() => disconnect())

test('Test 1: Save default - stock cut by qty_use × numoftime', async () => {
  const before01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const before02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)

  const res = await useCourse({
    courseBillId: process.env.TEST_COURSE_BILL_ID,
    treatments: [
      { healId: process.env.TEST_TREATMENT_ID_1, numoftime: 2 }
    ]
  })
  expect(res.status, 'API status').toBe(1)

  const after01 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV01)
  const after02 = await getItemQty(process.env.TEST_MEDICINE_ID_DHV02)

  // qty_use × numoftime: DHV01=1×2=2, DHV02=15×2=30
  expect(before01.quantity - after01.quantity, 'DHV01 should decrease by 2').toBe(2)
  expect(before02.quantity - after02.quantity, 'DHV02 should decrease by 30').toBe(30)
})
                                                                                                                                                                                                                                                                                                                                                                                                 