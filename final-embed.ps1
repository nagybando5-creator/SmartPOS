# Final script to embed MODERNIZED Supplier components
# Uses line-based replacement for reliability

$appJsPath = "c:\gazda - pos +főképernyő + menedzsment\js\app.js"
$modalPath = "c:\gazda - pos +főképernyő + menedzsment\supplier-modal-temp.js"
$mgmtPath = "c:\gazda - pos +főképernyő + menedzsment\supplier-management-temp.js"

Write-Host "🔧 Embedding MODERNIZED Supplier components..." -ForegroundColor Cyan

# Read files as line arrays
$appJsLines = Get-Content $appJsPath -Encoding UTF8
$modalLines = Get-Content $modalPath -Encoding UTF8
$mgmtLines = Get-Content $mgmtPath -Encoding UTF8

# Find line numbers (0-indexed)
$modalStartLineNo = -1
$mgmtStartLineNo = -1
$orderModalStartLineNo = -1

for ($i = 0; $i -lt $appJsLines.Count; $i++) {
    $line = $appJsLines[$i]
    # Updated pattern without emoji to handle encoding issues
    if ($line -match "BESZÁLLÍTÓ MODAL$" -and $modalStartLineNo -eq -1) {
        $modalStartLineNo = $i
        Write-Host "   Found SupplierModal comment at line $($i+1)" -ForegroundColor Gray
    }
    if ($line -match "BESZÁLLÍTÓ MENEDZSMENT KOMPONENS$" -and $mgmtStartLineNo -eq -1) {
        $mgmtStartLineNo = $i
        Write-Host "   Found SupplierManagement comment at line $($i+1)" -ForegroundColor Gray
    }
    if ($line -match "RENDELÉS MODAL" -and $orderModalStartLineNo -eq -1) {
        $orderModalStartLineNo = $i
        Write-Host "   Found OrderModal comment at line $($i+1)" -ForegroundColor Gray
    }
}

if ($modalStartLineNo -eq -1 -or $orderModalStartLineNo -eq -1) {
    Write-Host "❌ Could not find component markers in app.js" -ForegroundColor Red
    Write-Host "   modalStartLineNo: $modalStartLineNo" -ForegroundColor Yellow
    Write-Host "   orderModalStartLineNo: $orderModalStartLineNo" -ForegroundColor Yellow
    exit 1
}

# Remove header comments from temp files (first 3 lines only contains comments)
$modalContent = $modalLines[3..($modalLines.Count - 1)]
$mgmtContent = $mgmtLines[3..($mgmtLines.Count - 1)]

# Build new file:
# 1. Everything before the old SupplierModal (lines 0 to modalStartLineNo-1)
# 2. New SupplierModal content
# 3. Empty line
# 4. New SupplierManagement content
# 5. Everything after old SupplierManagement (orderModalStartLineNo onwards)

$newAppJs = @()

# Part 1: Before old SupplierModal
$newAppJs += $appJsLines[0..($modalStartLineNo - 1)]

# Part 2: New SupplierModal
$newAppJs += $modalContent

# Part 3: Empty lines
$newAppJs += ""
$newAppJs += ""

# Part 4: New SupplierManagement
$newAppJs += $mgmtContent

# Part 5: Empty lines before OrderModal
$newAppJs += ""
$newAppJs += ""

# Part 6: OrderModal and everything after
$newAppJs += $appJsLines[$orderModalStartLineNo..($appJsLines.Count - 1)]

# Write back
$newAppJs | Set-Content $appJsPath -Encoding UTF8

Write-Host "✅ Successfully embedded MODERNIZED components!" -ForegroundColor Green
Write-Host "   - SupplierModal: Payment presets, duplicate warnings, Ctrl+S" -ForegroundColor Gray
Write-Host "   - SupplierManagement: Full screen, stats, pagination, bulk, export/import" -ForegroundColor Gray
Write-Host ""
Write-Host "Please hard refresh (Ctrl+F5) the browser!" -ForegroundColor Cyan
