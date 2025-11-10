# سكريبت التثبيت السريع
# Run this script in PowerShell

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  تثبيت نظام الكاشير" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# خطوة 1: حذف node_modules إن وجد
if (Test-Path "node_modules") {
    Write-Host "[1/3] حذف node_modules القديم..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force node_modules -ErrorAction SilentlyContinue
    Write-Host "✓ تم حذف node_modules" -ForegroundColor Green
} else {
    Write-Host "[1/3] لا يوجد node_modules للحذف" -ForegroundColor Gray
}

# خطوة 2: حذف package-lock.json
if (Test-Path "package-lock.json") {
    Write-Host "[2/3] حذف package-lock.json..." -ForegroundColor Yellow
    Remove-Item package-lock.json -ErrorAction SilentlyContinue
    Write-Host "✓ تم حذف package-lock.json" -ForegroundColor Green
} else {
    Write-Host "[2/3] لا يوجد package-lock.json للحذف" -ForegroundColor Gray
}

# خطوة 3: تثبيت المكتبات
Write-Host "[3/3] تثبيت المكتبات..." -ForegroundColor Yellow
Write-Host "هذه العملية قد تستغرق بضع دقائق..." -ForegroundColor Gray
Write-Host ""

npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "  ✓ تم التثبيت بنجاح!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "لتشغيل التطبيق، استخدم:" -ForegroundColor Cyan
    Write-Host "  npm run electron:dev" -ForegroundColor White
    Write-Host ""
    Write-Host "أو للتطوير على الويب فقط:" -ForegroundColor Cyan
    Write-Host "  npm run dev" -ForegroundColor White
    Write-Host ""
} else {
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Red
    Write-Host "  ✗ حدث خطأ في التثبيت" -ForegroundColor Red
    Write-Host "========================================" -ForegroundColor Red
    Write-Host ""
    Write-Host "يرجى التحقق من رسالة الخطأ أعلاه" -ForegroundColor Yellow
}

