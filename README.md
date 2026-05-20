# Overnight AI Test - Use Course Modal

E2E tests ที่รัน auto ทุกคืน ตี 2 → ส่ง report เข้า Line ตอนเช้า

> Path: `C:\laragon\overnight-tests` (อยู่นอก project — ไม่หลุดเข้า git)

## โครงสร้าง

```
overnight-tests/
├── package.json              ← npm dependencies
├── playwright.config.js      ← config
├── .env.example              ← copy เป็น .env แล้วกรอกค่า
├── setup-test-data.js        ← รันครั้งแรก (สร้าง test data ใน MongoDB)
├── run-and-report.ps1        ← script ที่ Task Scheduler รัน
├── register-task.ps1         ← รันครั้งเดียวเพื่อตั้ง schedule
├── helpers/
│   ├── login.js
│   ├── mongo.js
│   ├── snapshot.js
│   ├── line-notify.js
│   └── use-course-modal.js
├── tests/
│   ├── test1-save-default.spec.js
│   ├── test2-save-override.spec.js
│   ├── test3-save-add.spec.js
│   ├── test4-save-delete.spec.js
│   └── test5-out-of-stock.spec.js
└── reports/                  ← screenshots + logs (auto-created)
```

## ขั้นตอน setup ครั้งแรก

### 1. ติดตั้ง dependencies
```powershell
cd C:\laragon\overnight-tests
npm install
npx playwright install chromium
```

### 2. คัดลอก .env.example เป็น .env
```powershell
copy .env.example .env
```

แล้วเปิดแก้ไข:
- `LINE_NOTIFY_TOKEN` — ขอจาก https://notify-bot.line.me/my/
- `LOGIN_USER` / `LOGIN_PASS` — บัญชีทดสอบของระบบ

### 3. สร้าง test patient ใน MySQL
ใน Laragon → phpMyAdmin → DB `dms_doctoreasetemporary`:
```sql
INSERT INTO patient (HN, Firstname, Lastname, Status)
VALUES ('TEST-NIGHT-001', 'Test', 'Night', 1);
```

### 4. สร้าง test course bill ใน MongoDB
```powershell
node setup-test-data.js
```
จะปริ้น IDs ที่ต้อง paste กลับเข้า .env (TEST_COURSE_BILL_ID, TEST_MEDICINE_ID_*)

### 5. ลอง run manual ก่อน
```powershell
npm test
```
ถ้าผ่านหมด ค่อย register schedule

### 6. ตั้ง Task Scheduler (รันใน admin PowerShell)
```powershell
.\register-task.ps1
```

จะรันอัตโนมัติทุกคืน ตี 2

## ตัวอย่าง morning report

```
Overnight Test - Use Course
Run: 04/05/2026 02:00:15
Duration: 35s

PASS: 4/5
FAIL: 1/5

--- Failed Tests ---
[FAIL] Test 5: Save with qty > stock
  Error: expected 'สต๊อกไม่พอ' but got ''
```

## คำสั่งที่ใช้บ่อย

```powershell
# รัน test ทั้งหมด
npm test

# รันแค่ test เดียว (ใช้ตอน debug)
npm run test:1
npm run test:5

# รันแบบเปิด browser ดูจริง (debug)
npm run test:headed

# Snapshot stock (manual)
npm run snapshot

# Restore stock
npm run restore

# ส่ง report ตอนนี้ (ใช้ผลรันล่าสุด)
npm run report

# ดู task ที่ register ไว้
Get-ScheduledTask -TaskName DoctorEaseOvernightTest

# Trigger รันตอนนี้เลย (ทดสอบ)
Start-ScheduledTask -TaskName DoctorEaseOvernightTest

# ลบ task
Unregister-ScheduledTask -TaskName DoctorEaseOvernightTest -Confirm:$false
```

## ⚠️ Safety

- ทุก run จะ **snapshot stock** ก่อนเริ่ม → restore หลังจบ (แม้ test fail)
- Test ใช้ **patient พิเศษ TEST-NIGHT-001** เท่านั้น ไม่กระทบ patient จริง
- Stock ที่กระทบ = TEST_MEDICINE_ID_* ที่ระบุใน .env เท่านั้น
- Run timeout = 90 นาที max

## Troubleshooting

| ปัญหา | แก้ |
|---|---|
| `MONGO_URI not set` | กรอก .env ให้ครบ |
| Login fail | ตรวจ user/pass + ตรวจว่า Laragon เปิดอยู่ตอนตี 2 |
| Selector not found | ดู screenshot ใน `reports/html/` |
| Stock ไม่ restore | รัน `npm run restore` ด้วยมือ |
| Task ไม่ทำงาน | `Get-ScheduledTask` เช็ค status |

## TODO (improvement future)

- [ ] เพิ่ม case ทดสอบ swap medicine (test 6)
- [ ] เพิ่ม case ทดสอบ recalc on numoftime change
- [ ] เพิ่ม visual regression (Percy/Chromatic)
- [ ] รวม test result history → trend chart
