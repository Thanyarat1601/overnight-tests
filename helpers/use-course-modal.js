/**
 * Helper to navigate to use course modal and interact with the medicine table
 */
async function openUseCourseModal(page, hn) {
  const baseURL = process.env.APP_URL
  // Navigate to patient view via POST /patientview/index (the system's standard navigation)
  // First go to any page to get csrf token
  await page.goto(`${baseURL}/`, { waitUntil: 'domcontentloaded' })
  const token = await page.evaluate(() => {
    return document.querySelector('meta[name="csrf-token"]')?.content
        || document.querySelector('input[name="_token"]')?.value
        || (window.Laravel && window.Laravel.csrfToken)
        || ''
  })

  // Submit a form to /patientview/index with the HN
  await page.evaluate(({ baseURL, hn, token }) => {
    const form = document.createElement('form')
    form.method = 'POST'
    form.action = baseURL + '/patientview/index'
    form.style.display = 'none'
    form.innerHTML =
      '<input name="_token" value="' + token + '">' +
      '<input name="HN" value="' + hn + '">' +
      '<input name="parentURL" value="' + window.location.href + '">'
    document.body.appendChild(form)
    form.submit()
  }, { baseURL, hn, token })

  // Wait for patient page load (top bar with use-course button appears)
  await page.waitForSelector('#btn-patient-use-course', { timeout: 20000 })

  // Click "ใช้คอร์ส"
  await page.click('#btn-patient-use-course')

  await page.waitForSelector('#courseuseeditorModal.in', { timeout: 15000 })
}

async function selectCourseInModal(page, courseBillId) {
  // Use select2 to pick the course
  await page.evaluate((id) => {
    const $sel = window.jQuery('#select-course-data')
    $sel.val(id).trigger('change')
  }, courseBillId)

  // Wait for medicine table to render
  await page.waitForSelector('.data-course-medicine .row-use-course', { timeout: 10000 })
}

async function checkTreatment(page, treatmentIndex, numoftime) {
  // Tick checkbox for the treatment row
  await page.click(`#chx-use-item-course-${treatmentIndex}`)
  // Set numoftime
  await page.fill(`#numberoftime-item-${treatmentIndex}`, String(numoftime))
  await page.dispatchEvent(`#numberoftime-item-${treatmentIndex}`, 'change')
}

async function setMedicineQty(page, medicineIndex, qty) {
  const sel = `.medicine-total-input[data-medicine-index="${medicineIndex}"]`
  await page.fill(sel, String(qty))
  await page.dispatchEvent(sel, 'change')
}

async function deleteMedicine(page, medicineIndex) {
  await page.click(`.delete-use-medicine[data-medicine-index="${medicineIndex}"]`)
}

async function addMedicine(page, medicineId, medicineName, qty) {
  // Wait for select2 to be ready
  await page.waitForSelector('#add-use-medicine-select')

  // Use select2 to set value
  await page.evaluate(({ id }) => {
    const $sel = window.jQuery('#add-use-medicine-select')
    // Add option if missing
    if ($sel.find(`option[value="${id}"]`).length === 0) {
      $sel.append(`<option value="${id}">added</option>`)
    }
    $sel.val(id).trigger('change')
  }, { id: medicineId })

  await page.fill('#add-use-medicine-qty', String(qty))
  await page.click('#add-use-medicine-btn')
  // Wait for the row to appear
  await page.waitForTimeout(300)
}

async function clickSave(page) {
  await page.click('#btn-use-course')
}

module.exports = {
  openUseCourseModal,
  selectCourseInModal,
  checkTreatment,
  setMedicineQty,
  deleteMedicine,
  addMedicine,
  clickSave
}
