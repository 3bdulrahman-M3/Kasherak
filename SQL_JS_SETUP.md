# دليل استخدام SQLite مع sql.js

## ✅ ما تم إنجازه:

تم تحويل قاعدة البيانات من `better-sqlite3` إلى `sql.js` لتجنب مشاكل Python وأدوات البناء.

### المميزات:
- ✅ لا يحتاج Python أو أدوات البناء
- ✅ يعمل مباشرة بعد `npm install`
- ✅ البيانات محفوظة في ملف `.db` قابل للنسخ الاحتياطي
- ✅ يمكن فتح الملف بأي أداة SQLite (مثل DB Browser for SQLite)

## 📦 التثبيت:

```bash
npm install
```

سيتم تثبيت `sql.js` تلقائياً بدون مشاكل.

## 🗄️ موقع قاعدة البيانات:

في Electron، قاعدة البيانات محفوظة في:

### Windows:
```
C:\Users\[اسم-المستخدم]\AppData\Roaming\cashier-system\cashier.db
```

### Linux:
```
~/.config/cashier-system/cashier.db
```

### Mac:
```
~/Library/Application Support/cashier-system/cashier.db
```

## 🔄 نسخ احتياطي للبيانات:

### نسخ قاعدة البيانات:
ببساطة انسخ ملف `cashier.db` من المجلد أعلاه إلى مكان آمن.

### استعادة قاعدة البيانات:
انسخ ملف `cashier.db` إلى المجلد أعلاه واستبدل الملف القديم.

## 🎯 كيفية فتح قاعدة البيانات:

يمكنك فتح ملف `cashier.db` باستخدام:

1. **DB Browser for SQLite** (مجاني وسهل الاستخدام)
   - تحميل من: https://sqlitebrowser.org/
   
2. **أي أداة SQLite أخرى** (مثل DBeaver, SQLiteStudio)

## 🔧 نقل البيانات من localStorage:

إذا كان لديك بيانات في localStorage من النسخة السابقة:

1. افتح التطبيق
2. افتح DevTools (F12)
3. اذهب إلى Console
4. استخدم الأوامر التالية:

```javascript
// نقل المنتجات
const products = JSON.parse(localStorage.getItem('cashier_products') || '[]')
for (const p of products) {
  await window.electronAPI.addProduct(p)
}

// نقل الموردين
const suppliers = JSON.parse(localStorage.getItem('cashier_suppliers') || '[]')
for (const s of suppliers) {
  await window.electronAPI.addSupplier(s)
}

// نقل فواتير المبيعات
const invoices = JSON.parse(localStorage.getItem('cashier_invoices') || '[]')
for (const inv of invoices) {
  await window.electronAPI.addInvoice(inv)
}

// نقل فواتير الشراء
const purchaseInvoices = JSON.parse(localStorage.getItem('cashier_purchase_invoices') || '[]')
for (const inv of purchaseInvoices) {
  await window.electronAPI.addPurchaseInvoice(inv)
}

// نقل الديون
const debts = JSON.parse(localStorage.getItem('cashier_debts') || '[]')
for (const debt of debts) {
  await window.electronAPI.addDebt(debt)
}
```

## 📝 ملاحظات:

- قاعدة البيانات تُحفظ تلقائياً بعد كل تعديل
- قاعدة البيانات تُحفظ أيضاً عند إغلاق التطبيق
- جميع البيانات محلية 100% - لا توجد اتصالات خارجية
- يمكن نسخ ملف `.db` بسهولة كنسخ احتياطي

## 🚀 الخطوات التالية:

1. شغّل التطبيق:
   ```bash
   npm run electron:dev
   ```

2. تحقق من أن قاعدة البيانات تعمل

3. (اختياري) انقل البيانات من localStorage إذا لزم الأمر

4. استمتع بقاعدة بيانات SQLite حقيقية! 🎉
