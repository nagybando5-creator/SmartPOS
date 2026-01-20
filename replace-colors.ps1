$path = "c:\gazda - pos +főképernyő + menedzsment\js\app.js"
$content = Get-Content -Path $path -Raw -Encoding UTF8

# Replace 'slate' with 'zinc' globally
# This changes bg-slate-950 -> bg-zinc-950, text-slate-400 -> text-zinc-400, etc.
$newContent = $content -replace "slate", "zinc"

# Also replace 'gray' with 'zinc' just in case
$newContent = $newContent -replace "gray", "zinc"

Set-Content -Path $path -Value $newContent -Encoding UTF8
Write-Host "Replaced all 'slate' and 'gray' with 'zinc' in $path"
