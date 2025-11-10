# دليل التثبيت والتشغيل

## الخطوات المطلوبة

### 1. تثبيت المتطلبات الأساسية

تأكد من تثبيت:
- **Node.js** (الإصدار 18 أو أحدث)
- **npm** أو **yarn**

### 2. تثبيت المكتبات

```bash
npm install
```

### 3. تشغيل التطبيق في وضع التطوير

```bash
npm run electron:dev
```

هذا الأمر سيقوم بـ:
- تشغيل Vite dev server على المنفذ 5173
- تشغيل Electron عند جاهزية الخادم

### 4. بناء التطبيق للإنتاج

```bash
npm run build
npm run electron:build
```

## ملاحظات مهمة

### بيانات الدخول الافتراضية
- **اسم المستخدم**: admin
- **كلمة المرور**: admin123

### قاعدة البيانات
- قاعدة البيانات SQLite سيتم إنشاؤها تلقائياً في مجلد بيانات المستخدم
- في Windows: `%APPDATA%/cashier-system/cashier.db`
- في Linux/Mac: `~/.config/cashier-system/cashier.db`

### حل المشاكل

#### مشكلة في تثبيت better-sqlite3
إذا واجهت مشكلة في تثبيت `better-sqlite3`، قد تحتاج إلى:
- تثبيت أدوات البناء لـ Node.js:
  - Windows: `npm install --global windows-build-tools`
  - Linux: `sudo apt-get install build-essential`
  - Mac: `xcode-select --install`

#### مشكلة في Electron
إذا لم يعمل Electron:
- تأكد من تثبيت جميع المكتبات: `npm install`
- جرب حذف `node_modules` وإعادة التثبيت: `rm -rf node_modules && npm install`

## الميزات المتاحة

✅ نظام تسجيل دخول آمن
✅ إدارة الفواتير الكاملة
✅ جرد المخزون
✅ إدارة الديون والمدفوعات
✅ تقارير مفصلة مع رسوم بيانية
✅ تصميم عصري مع أنيميشن

## التطوير

للتطوير على الويب فقط (بدون Electron):
```bash
npm run dev
```

سيتم فتح التطبيق على: http://localhost:5173

## الدعم

إذا واجهت أي مشاكل، تأكد من:
1. تثبيت جميع المتطلبات
2. استخدام Node.js 18 أو أحدث
3. التأكد من عدم وجود أخطاء في وحدة التحكم

