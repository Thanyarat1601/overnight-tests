/**
 * MongoDB helper - connect, query, verify stock changes
 */
const { MongoClient, ObjectId } = require('mongodb')

let _client = null
let _db = null

async function connect() {
  if (_db) return _db
  const uri = process.env.MONGO_URI
  if (!uri) throw new Error('MONGO_URI not set in .env')
  _client = new MongoClient(uri)
  await _client.connect()
  _db = _client.db(process.env.MONGO_DB || 'dms_doctoreasetemporary')
  return _db
}

async function disconnect() {
  if (_client) await _client.close()
  _client = null
  _db = null
}

async function getItemQty(itemId, branchCode = '01') {
  const db = await connect()
  const centerItem = await db.collection('items').findOne({ _id: new ObjectId(itemId) })
  if (!centerItem) return null
  // Find the branch item with same code
  const stockBranch = await db.collection('stocks').findOne({ stock_branch: branchCode })
  let branchItem = null
  if (stockBranch) {
    branchItem = await db.collection('items').findOne({ code: centerItem.code, stock: stockBranch._id })
  }
  return {
    name: centerItem.name1 || '',
    quantity: branchItem ? (branchItem.quantity || 0) : 0,           // branch qty (the one that gets cut)
    quantity_total: centerItem.quantity_total || 0                   // center qty
  }
}

async function getCourseBill(courseBillId) {
  const db = await connect()
  return db.collection('course_bills').findOne({ _id: new ObjectId(courseBillId) })
}

async function getCourseListItemId(courseBillId, healId) {
  const cb = await getCourseBill(courseBillId)
  if (!cb) return null
  const entry = (cb.course_list || []).find(c => String(c.heal_id) === String(healId))
  return entry ? String(entry._id) : null
}

async function getCourseRemain(courseBillId, healId) {
  const cb = await getCourseBill(courseBillId)
  if (!cb) return null
  const entry = (cb.course_list || []).find(c => String(c.heal_id) === String(healId))
  return entry ? (entry.number_of_time || 0) : null
}

async function resetCourseRemain(courseBillId) {
  const db = await connect()
  const cb = await getCourseBill(courseBillId)
  if (!cb) return false
  // Reset every course_list entry's number_of_time to its default (or 100 if missing)
  const updated = (cb.course_list || []).map(c => ({
    ...c,
    number_of_time: c.number_of_time_default || 100
  }))
  const total = updated.reduce((s, c) => s + (c.number_of_time || 0), 0)
  await db.collection('course_bills').updateOne(
    { _id: new ObjectId(courseBillId) },
    { $set: { course_list: updated, number_of_time_total: total } }
  )
  return true
}

module.exports = { connect, disconnect, getItemQty, getCourseBill, getCourseListItemId, getCourseRemain, resetCourseRemain, ObjectId }
