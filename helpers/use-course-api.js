/**
 * High-level helper to call POST /course/using endpoint
 * Builds the request payload and submits it
 */
const { getClient, getCsrf } = require('./api-client')
const { getCourseListItemId } = require('./mongo')

/**
 * Call /course/using
 * @param {Object} opts
 * @param {string} opts.courseBillId - course_bill _id
 * @param {Array} opts.treatments - [{ healId, numoftime }]
 * @param {Array} [opts.medicineList] - optional override [{ medicien_id, medicien_name, qty }]
 */
async function useCourse({ courseBillId, treatments, medicineList = [], dataDf = [] }) {
  const client = await getClient()
  const csrf = getCsrf()

  // Build data array — each treatment needs its sub-document item_id
  const data = []
  for (const t of treatments) {
    const itemId = await getCourseListItemId(courseBillId, t.healId)
    if (!itemId) throw new Error(`Treatment ${t.healId} not found in course bill`)
    data.push({
      index: data.length,
      id: t.healId,
      item_id: itemId,
      numoftime: t.numoftime
    })
  }

  const payload = {
    id: courseBillId,
    data: JSON.stringify(data),
    data_df: JSON.stringify([]),
    branch: JSON.stringify({ branch_code: '01', branch_name: 'Test Branch' }),
    mode: 0,
    hn: process.env.TEST_PATIENT_HN,
    noti_mode: 'false',
    uc_custom_date: dateString(),
    useCourseSeperateDay: 'false',
    useCourseRemark: 'overnight test',
    hn_use_course: process.env.TEST_PATIENT_HN,
    patientName_use_course: 'Test Night',
    share_course_active: 'false',
    show_print_receipt: 'false',
    medicine_list: JSON.stringify(medicineList),
    _token: csrf
  }

  // Convert nested arrays to flat form-encoded fields (Laravel needs)
  // Actually Laravel can parse JSON-encoded arrays from form data. Let's send as form-encoded.
  // But $req->data needs to be array, not string. Let's send each as nested fields.
  const formData = new URLSearchParams()

  // basic fields
  formData.append('id', payload.id)
  formData.append('mode', String(payload.mode))
  formData.append('hn', payload.hn)
  formData.append('noti_mode', payload.noti_mode)
  formData.append('uc_custom_date', payload.uc_custom_date)
  formData.append('useCourseSeperateDay', payload.useCourseSeperateDay)
  formData.append('useCourseRemark', payload.useCourseRemark)
  formData.append('hn_use_course', payload.hn_use_course)
  formData.append('patientName_use_course', payload.patientName_use_course)
  formData.append('share_course_active', payload.share_course_active)
  formData.append('show_print_receipt', payload.show_print_receipt)
  formData.append('_token', csrf)

  // branch object
  formData.append('branch[branch_code]', '01')
  formData.append('branch[branch_name]', 'Test Branch')

  // data array (treatments)
  data.forEach((d, i) => {
    formData.append(`data[${i}][index]`, String(d.index))
    formData.append(`data[${i}][id]`, d.id)
    formData.append(`data[${i}][item_id]`, d.item_id)
    formData.append(`data[${i}][numoftime]`, String(d.numoftime))
  })

  // medicine_list array
  medicineList.forEach((m, i) => {
    formData.append(`medicine_list[${i}][medicien_id]`, m.medicien_id || '')
    formData.append(`medicine_list[${i}][medicien_name]`, m.medicien_name || '')
    formData.append(`medicine_list[${i}][qty]`, String(m.qty || 0))
  })

  // data_df array (doctor fee assignments)
  dataDf.forEach((d, i) => {
    formData.append(`data_df[${i}][heal_id]`, d.heal_id || '')
    formData.append(`data_df[${i}][code]`, d.code || '')
    formData.append(`data_df[${i}][name]`, d.name || '')
    formData.append(`data_df[${i}][df]`, String(d.df || 0))
    formData.append(`data_df[${i}][amount]`, String(d.amount || 1))
  })

  const res = await client.post('/course/using', formData.toString(), {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-Requested-With': 'XMLHttpRequest'
    }
  })

  return res.data
}

function dateString() {
  const d = new Date()
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const yyyy = d.getFullYear()
  return `${dd}-${mm}-${yyyy}`
}

module.exports = { useCourse }
