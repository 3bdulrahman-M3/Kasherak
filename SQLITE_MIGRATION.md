# دليل تحويل قاعدة البيانات إلى SQLite

## ✅ ما تم إنجازه:

1. ✅ إضافة `better-sqlite3` إلى `package.json`
2. ✅ إنشاء `electron/database.js` مع جميع الجداول
3. ✅ تحديث `electron/main.js` لإضافة IPC handlers
4. ✅ تحديث `electron/preload.js` لإضافة API
5. ✅ تحديث `src/services/database.js` لاستخدام SQLite مع fallback لـ localStorage

## 📦 التثبيت:

### الخطوة 1: تثبيت أدوات البناء (إذا لم تكن مثبتة)

#### Windows:
```powershell
# تثبيت Python من python.org أو Microsoft Store
# ثم:
npm install --global windows-build-tools
```

#### Linux:
```bash
sudo apt-get install build-essential python3
```

#### Mac:
```bash
xcode-select --install
```

### الخطوة 2: تثبيت المكتبات

```bash
npm install
```

سيتم تثبيت `better-sqlite3` تلقائياً.

## 🗄️ موقع قاعدة البيانات:

في Electron، قاعدة البيانات محفوظة في:
- **Windows**: `%APPDATA%\cashier-system\cashier.db`
- **Linux**: `~/.config/cashier-system/cashier.db`
- **Mac**: `~/Library/Application Support/cashier-system/cashier.db`

## 🔄 نقل البيانات من localStorage:

إذا كان لديك بيانات في localStorage، يمكن نقلها يدوياً:

1. افتح DevTools في التطبيق
2. اذهب إلى Console
3. استخدم الأوامر التالية:

```javascript
// نقل المنتجات
const products = JSON.parse(localStorage.getItem('cashier_products') || '[]')
products.forEach(p => {
  window.electronAPI.addProduct(p)
})

// نقل الموردين
const suppliers = JSON.parse(localStorage.getItem('cashier_suppliers') || '[]')
suppliers.forEach(s => {
  window.electronAPI.addSupplier(s)
})

// نقل الفواتير
const invoices = JSON.parse(localStorage.getItem('cashier_invoices') || '[]')
invoices.forEach(inv => {
  window.electronAPI.addInvoice(inv)
})
```

## 🎯 المميزات الجديدة:

### 1. قاعدة بيانات محلية في ملف واحد
- ملف `cashier.db` يمكن نسخه بسهولة
- نسخ الملف = نسخ احتياطي كامل

### 2. استعلامات SQL قوية
- يمكن عمل استعلامات معقدة
- أداء أفضل مع البيانات الكبيرة

### 3. Transactions
- جميع العمليات آمنة
- إذا فشلت عملية، يتم التراجع تلقائياً

### 4. Foreign Keys
- العلاقات بين الجداول محفوظة
- لا يمكن حذف بيانات مرتبطة

### 5. Indexes
- فهارس للبحث السريع
- أداء أفضل للاستعلامات

## 🔧 حل المشاكل:

### مشكلة: فشل تثبيت better-sqlite3

**الحل:**
1. تأكد من تثبيت Python
2. تأكد من تثبيت أدوات البناء
3. احذف `node_modules` وأعد التثبيت:
   ```bash
   rm -rf node_modules package-lock.json
   npm install
   ```

### مشكلة: قاعدة البيانات لا تعمل

**الحل:**
1. تأكد من أن Electron يبدأ بشكل صحيح
2. تحقق من Console للأخطاء
3. تأكد من أن `electron/database.js` موجود

## 📝 ملاحظات:

- النظام يعمل مع SQLite في Electron
- في المتصفح، يستخدم localStorage كـ fallback
- البيانات محلية 100% - لا توجد اتصالات خارجية
- يمكن فتح ملف `cashier.db` بأي أداة SQLite (مثل DB Browser for SQLite)

## 🚀 الخطوات التالية:

1. شغّل التطبيق:
   ```bash
   npm run electron:dev
   ```

2. تحقق من أن قاعدة البيانات تعمل

3. اختبر جميع الوظائف

4. (اختياري) انقل البيانات من localStorage إذا لزم الأمر

