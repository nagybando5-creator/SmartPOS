Set WshShell = CreateObject("WScript.Shell")
Set FSO = CreateObject("Scripting.FileSystemObject")
CurrentPath = FSO.GetParentFolderName(WScript.ScriptFullName)

' 1. Start Main Server (Headless)
' Logs output to server_log.txt for debugging
WshShell.Run "cmd /c cd /d """ & CurrentPath & """ && node server.js > server_log.txt 2>&1", 0, False

' 2. Start Print Agent (Headless)
' Logs output to print_agent_log.txt for debugging
WshShell.Run "cmd /c cd /d """ & CurrentPath & "\print-agent"" && node server.js > print_agent_log.txt 2>&1", 0, False

MsgBox "AllinPOS Szolgáltatások (Szerver + Nyomtató) elindultak a háttérben!", 64, "Gazda POS"
