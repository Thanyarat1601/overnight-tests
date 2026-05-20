/**
 * Snapshot/restore stock quantities for test items
 * Usage:
 *   node helpers/snapshot.js backup    # save current stock to file
 *   node helpers/snapshot.js restore   # restore from file
 */
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') })
const fs = require('fs')
const path = require('path')
const { connect, disconnect, ObjectId } = require('./mongo')

const SNAPSHOT_FILE = path.join(__dirname, '..', 'reports', 'stock-snapshot.json')

const TEST_ITEM_IDS = [
  process.env.TEST_MEDICINE_ID_DHV01,
  process.env.TEST_MEDICINE_ID_DHV02,
  process.env.TEST_MEDICINE_ID_EXTRA
].filter(Boolean)

async function backup() {
  const db = await connect()
  const snapshot = {}
  for (const id of TEST_ITEM_IDS) {
    const items = await db.collection('items').find({
      $or: [
        { _id: new ObjectId(id) },
        { code: (await db.collection('items').findOne({ _id: new ObjectId(id) }))?.code }
      ]
    }).toArray()
    snapshot[id] = items.map(it => ({
      _id: it._id.toString(),
      code: it.code,
      stock: it.stock?.toString(),
      quantity: it.quantity || 0,
      quantity_total: it.quantity_total || 0
    }))
  }
  fs.writeFileSync(SNAPSHOT_FILE, JSON.stringify({ at: new Date().toISOString(), items: snapshot }, null, 2))
  console.log('Snapshot saved to', SNAPSHOT_FILE)
  console.log(JSON.stringify(snapshot, null, 2))
  await disconnect()
}

async function restore() {
  if (!fs.existsSync(SNAPSHOT_FILE)) {
    console.error('No snapshot file found at', SNAPSHOT_FILE)
    process.exit(1)
  }
  const data = JSON.parse(fs.readFileSync(SNAPSHOT_FILE, 'utf-8'))
  const db = await connect()
  let restored = 0
  for (const id of Object.keys(data.items)) {
    for (const it of data.items[id]) {
      await db.collection('items').updateOne(
        { _id: new ObjectId(it._id) },
        { $set: { quantity: it.quantity, quantity_total: it.quantity_total } }
      )
      restored++
    }
  }
  console.log(`Restored ${restored} item rows from snapshot at`, data.at)
  await disconnect()
}

const cmd = process.argv[2]
if (cmd === 'backup') backup().catch(e => { console.error(e); process.exit(1) })
else if (cmd === 'restore') restore().catch(e => { console.error(e); process.exit(1) })
else {
  console.log('Usage: node snapshot.js [backup|restore]')
  process.exit(1)
}
