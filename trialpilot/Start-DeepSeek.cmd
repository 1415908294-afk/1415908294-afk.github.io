@echo off
cd /d "%~dp0"
where node >nul 2>&1 || (echo Please install Node.js 24 first. & pause & exit /b 1)
powershell.exe -NoProfile -Command "$ErrorActionPreference='Stop'; if (-not $env:DEEPSEEK_API_KEY) { $k=Read-Host 'Enter a new DeepSeek API key (hidden)' -AsSecureString; $env:DEEPSEEK_API_KEY=[Net.NetworkCredential]::new('', $k).Password }; try { node server.cjs --verify --open } finally { Remove-Item Env:DEEPSEEK_API_KEY -ErrorAction SilentlyContinue }"
pause
