Dim shell
Set shell = CreateObject("WScript.Shell")
shell.Run "cmd /c cd /d """ & CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName) & """ && node_modules\.bin\electron.cmd .", 0, False
Set shell = Nothing
