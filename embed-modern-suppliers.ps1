# Embed MODERNIZED Supplier Components into app.js
# This replaces the OLD components with the NEW modernized versions

$appJsPath = "c:\gazda - pos +főképernyő + menedzsment\js\app.js"
$modalPath = "c:\gazda - pos +főképernyő + menedzsment\supplier-modal-temp.js"
$mgmtPath = "c:\gazda - pos +főképernyő + menedzsment\supplier-management-temp.js"

Write-Host "🔧 Embedding MODERNIZED Supplier components into app.js..." -ForegroundColor Cyan

# Read all files
$appJs = Get-Content $appJsPath -Raw -Encoding UTF8
$modalCode = Get-Content $modalPath -Raw -Encoding UTF8
$mgmtCode = Get-Content $mgmtPath -Raw -Encoding UTF8

# Clean up temp files - remove header comments, keep only the function definitions
$modalCode = $modalCode -replace '(?s)^.*?(// 📦 BESZÁLLÍTÓ MODAL)', '$1'
$mgmtCode = $mgmtCode -replace '(?s)^.*?(// 📦 BESZÁLLÍTÓ MENEDZSMENT)', '$1'

# Build the replacement
$replacement = @"
$modalCode

$mgmtCode
"@

# Find and replace the OLD SupplierModal and SupplierManagement
# Pattern: from "// 📦 BESZÁLLÍTÓ MODAL" to just before "// 📦 RENDELÉS MODAL"
$pattern = '(?s)// 📦 BESZÁLLÍTÓ MODAL\r?\nfunction SupplierModal.*?\r?\n\}\r?\n\r?\n\r?\n// 📦 BESZÁLLÍTÓ MENEDZSMENT KOMPONENS\r?\nfunction SupplierManagement.*?\r?\n    \);\r?\n\}\r?\n\r?\n\r?\n(?=// 📦 RENDELÉS MODAL)'

if ($appJs -match $pattern) {
    $newAppJs = $appJs -replace $pattern, ($replacement + "`r`n`r`n")
    Set-Content $appJsPath $newAppJs -Encoding UTF8 -NoNewline
    Write-Host "✅ Successfully embedded MODERNIZED components!" -ForegroundColor Green
    Write-Host "   - SupplierModal: With payment presets, duplicate check, keyboard shortcuts" -ForegroundColor Gray
    Write-Host "   - SupplierManagement: Full screen, stats, pagination, bulk actions, export/import" -ForegroundColor Gray
}
else {
    Write-Host "⚠️ Exact pattern not found. Trying simpler approach..." -ForegroundColor Yellow
    
    # Simpler pattern - just find the component function definitions
    $simplePattern = '(?s)(// 📦 BESZÁLLÍTÓ MODAL\r?\nfunction SupplierModal\([^)]+\)[\s\S]*?^\}\r?\n\r?\n\r?\n// 📦 BESZÁLLÍTÓ MENEDZSMENT KOMPONENS\r?\nfunction SupplierManagement\([^)]+\)[\s\S]*?^\}\r?\n\r?\n)(?=// 📦 RENDELÉS MODAL)'
    
    if ($appJs -match $simplePattern) {
        $newAppJs = $appJs -replace $simplePattern, ($replacement + "`r`n`r`n")
        Set-Content $appJsPath $newAppJs -Encoding UTF8 -NoNewline
        Write-Host "✅ Successfully embedded MODERNIZED components (alt method)!" -ForegroundColor Green
    }
    else {
        Write-Host "❌ Could not find components to replace. Manual intervention needed." -ForegroundColor Red
        Write-Host "   Looking for: '// 📦 BESZÁLLÍTÓ MODAL' followed by SupplierModal function" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Done! Please hard refresh (Ctrl+F5) the browser." -ForegroundColor Cyan
