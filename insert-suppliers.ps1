# PowerShell script to insert supplier components into app.js

$appJsPath = "c:\gazda - pos +főképernyő + menedzsment\js\app.js"
$supplierModalPath = "c:\gazda - pos +főképernyő + menedzsment\supplier-modal-temp.js"
$supplierManagementPath = "c:\gazda - pos +főképernyő + menedzsment\supplier-management-temp.js"

# Read files
$appJs = Get-Content -Path $appJsPath -Raw
$supplierModalCode = Get-Content -Path $supplierModalPath -Raw
$supplierManagementCode = Get-Content -Path $supplierManagementPath -Raw

# Remove the header comments from temp files
$supplierModalCode = $supplierModalCode -replace '(?s)^// BESZÁLLÍTÓ KOMPONENSEK.*?\r?\n\r?\n', ('')
$supplierManagementCode = $supplierManagementCode -replace '(?s)^// SUPPLIER MANAGEMENT.*?\r?\n\r?\n', ''

# Find insertion point after AlertModal function (after line "}\r\n\r\n")
# Look for the pattern: "}\r\n}\r\n\r\n" which is the end of AlertModal
$pattern = '(?<=// ⚠️ FIGYELMEZTETŐ MODAL\r?\nfunction AlertModal.*?}\r?\n)\r?\nfunction App\('

# Insert supplier components before App function
$replacement = "`n`n" + $supplierModalCode.Trim() + "`n`n" + $supplier ManagementCode.Trim() + "`n`nfunction App("

$newAppJs = $appJs -replace $pattern, $replacement

# Write back
Set-Content -Path $appJsPath -Value $newAppJs -NoNewline

Write-Host "Beszállító komponensek sikeresen beszúrva az app.js-be!" -ForegroundColor Green
