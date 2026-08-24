# WPC-BR Hub - Script de Inicializacao (SQLite)
# Execucao: powershell -ExecutionPolicy Bypass -File start.ps1

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  WPC-BR Hub - Iniciando Sistema" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 1. Iniciar backend
Write-Host "[1/2] Iniciando backend (porta 3001)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\server'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 3

# 2. Iniciar frontend
Write-Host "[2/2] Iniciando frontend (porta 5173)..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\client'; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Sistema iniciado com sucesso!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Frontend: http://localhost:5173" -ForegroundColor Cyan
Write-Host "  Backend:  http://localhost:3001" -ForegroundColor Cyan
Write-Host "  Login:    admin@wpc-hub.com / admin123" -ForegroundColor Cyan
Write-Host ""
Write-Host "Pressione Enter para fechar esta janela..." -ForegroundColor Gray
Read-Host
