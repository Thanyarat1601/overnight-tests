/**
 * One-time setup: create test patient + course bill in MongoDB
 * Usage: node setup-test-data.js
 *
 * Outputs IDs to add to your .env file
 */
require('dotenv').config()
const { MongoClient, ObjectId } = require('mongodb')

async function main() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    console.error('Set MONGO_URI in .env first')
    process.exit(1)
  }

  const client = new MongoClient(uri)
  await client.connect()
  const db = client.db(process.env.MONGO_DB || 'dms_doctoreasetemporary')

  console.log('Setting up test data...')

  // 1. Find 2 treatments to use as test (any active listheal)
  const treatments = await db.collection('listheals').find({ status: { $ne: 'inactive' } }).limit(2).toArray()
  if (treatments.length < 2) {
    console.error('Need at least 2 listheals entries in DB')
    process.exit(1)
  }
  console.log('Treatments:', treatments.map(t => `${t._id} - ${t.name_th}`).join('\n  '))

  // 2. Find 3 CENTER medicine items that ALSO have stock in branch 01 (Dr.Ease)
  const stockCenter = await db.collection('stocks').findOne({ stock_branch: 'center' })
  const stockBranch01 = await db.collection('stocks').findOne({ stock_branch: '01' })
  if (!stockCenter || !stockBranch01) {
    console.error('Required stock entries (center / branch 01) not found')
    process.exit(1)
  }

  // Find center items with abundant quantity_total
  const centerCandidates = await db.collection('items').find({
    stock: stockCenter._id,
    quantity_total: { $gt: 100 }
  }).limit(50).toArray()
  console.log('Center candidates with qty_total > 100:', centerCandidates.length)

  // Filter to those that also have a branch-01 record with stock
  const meds = []
  for (const c of centerCandidates) {
    const branchRec = await db.collection('items').findOne({
      code: c.code,
      stock: stockBranch01._id,
      quantity: { $gt: 100 }
    })
    if (branchRec) meds.push(c)
    if (meds.length >= 3) break
  }
  if (meds.length < 3) {
    console.error('Could not find 3 medicines with both center qty_total > 100 and branch 01 qty > 100. Found:', meds.length)
    process.exit(1)
  }
  console.log('Medicines:', meds.map(m => `${m._id} - ${m.name1} (qty: ${m.quantity})`).join('\n  '))

  // 3. Upsert test patient (in MySQL via raw query - skipped here, do manually)
  // For now, assume patient already exists in MySQL

  // 4. Remove any existing test course_bill
  await db.collection('course_bills').deleteMany({ 'data_hn.hn': process.env.TEST_PATIENT_HN || 'TEST-NIGHT-001' })

  // 5. Create new course_bill
  const courseBill = {
    name: 'Test DHV Course',
    data_hn: { hn: process.env.TEST_PATIENT_HN || 'TEST-NIGHT-001', name: 'Test Night' },
    course_list: [
      { heal_id: treatments[0]._id, number_of_time: 100, number_of_time_default: 100, price: 0 },
      { heal_id: treatments[1]._id, number_of_time: 100, number_of_time_default: 100, price: 0 }
    ],
    course_list_medicien: [
      { heal_id: treatments[0]._id, heal_name: treatments[0].name_th, medicien_id: meds[0]._id, medicien_name: meds[0].name1, qty_use: 1, qty_all: 100 },
      { heal_id: treatments[0]._id, heal_name: treatments[0].name_th, medicien_id: meds[1]._id, medicien_name: meds[1].name1, qty_use: 15, qty_all: 1500 }
    ],
    number_of_time_total: 200,
    number_of_time_total_default: 200,
    usemode: false,
    status: 'active',
    start_date: new Date(),
    due_date: new Date('2030-12-31'),
    created_at: new Date(),
    create_by_branch: '01'
  }
  const result = await db.collection('course_bills').insertOne(courseBill)
  console.log('\n=== Created course_bill: ===')
  console.log('  _id:', result.insertedId.toString())

  console.log('\n=== Add to .env ===')
  console.log(`TEST_COURSE_BILL_ID=${result.insertedId}`)
  console.log(`TEST_TREATMENT_ID_1=${treatments[0]._id}`)
  console.log(`TEST_TREATMENT_ID_2=${treatments[1]._id}`)
  console.log(`TEST_MEDICINE_ID_DHV01=${meds[0]._id}`)
  console.log(`TEST_MEDICINE_ID_DHV02=${meds[1]._id}`)
  console.log(`TEST_MEDICINE_ID_EXTRA=${meds[2]._id}`)

  await client.close()
}

main().catch(e => { console.error(e); process.exit(1) })
