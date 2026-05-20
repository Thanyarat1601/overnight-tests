// Find medicines that exist in branch 01 with sufficient stock
require('dotenv').config()
const { MongoClient, ObjectId } = require('mongodb')

;(async () => {
  const c = new MongoClient(process.env.MONGO_URI)
  await c.connect()
  const db = c.db('mris')
  const stockBranch01 = (await db.collection('stocks').findOne({ stock_branch: '01' }))._id
  console.log('Branch 01 stock _id:', stockBranch01.toString())

  const meds = await db.collection('items').find({
    stock: stockBranch01,
    quantity: { $gt: 1000 }
  }).limit(5).toArray()

  console.log('\nMedicines in branch 01 with qty>1000:')
  meds.forEach(m => console.log('  ' + m._id.toString() + '  ' + m.name1 + ' (qty: ' + m.quantity + ')'))

  await c.close()
})()
