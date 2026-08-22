<# 
.SYNOPSIS
    Despliega el sistema de estacionamiento on-premise usando Docker Compose
.DESCRIPTION
    Script de despliegue para Windows PowerShell
#>

param(
    [switch]$Build,
    [switch]$NoCache,
    [switch]$Detach,
    [switch]$Stop,
    [switch]$Restart,
    [switch]$Logs,
    [string]$Service = ""
)

$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$ProjectDir = Join-Path $ProjectDir ".."
Set-Location $ProjectDir

function Write-Color($Message, $Color = "Green") {
    Write-Host $Message -ForegroundColor $Color
}

function Check-Docker {
    if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Color "Docker no está instalado" Red
        exit 1
    }
    if (-not (Get-Command docker-compose -ErrorAction SilentlyContinue) -and -not (docker compose version -ErrorAction SilentlyContinue)) {
        Write-Color "Docker Compose no está instalado" Red
        exit 1
    }
}

function Create-EnvFile {
    $envPath = Join-Path $ProjectDir ".env"
    if (-not (Test-Path $envPath)) {
        Write-Color "Creando archivo .env..." Yellow
        
        $dbPass = [System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
        $redisPass = [System.Convert]::ToBase64String((1..32 | ForEach-Object { Get-Random -Maximum 256 }))
        $secretKey = [System.Convert]::ToBase64String((1..64 | ForEach-Object { Get-Random -Maximum 256 }))
        
        @"
# Database
DB_PASSWORD=$dbPass
POSTGRES_DB=parking
POSTGRES_USER=parking_user

# Redis
REDIS_PASSWORD=$redisPass

# Security
SECRET_KEY=$secretKey
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

# Hardware GPIO
GPIO_CHIP=gpiochip0
BARRIER_ENTRY_PIN=17
BARRIER_EXIT_PIN=27
BARRIER_PULSE_DURATION=0.5

# Printer
PRINTER_PORT=/dev/usb/lp0
PRINTER_BAUDRATE=9600

# RFID
RFID_PORT=/dev/ttyUSB0
RFID_BAUDRATE=9600
RFID_TIMEOUT=1.0

# ANPR
ANPR_URL=http://anpr:8080
ANPR_TOKEN=
ANPR_REGIONS=es,mx,ar,cl,co,pe

# Logging
LOG_LEVEL=INFO
LOG_FORMAT=json

# Frontend
VITE_API_URL=http://localhost:8000
VITE_WS_URL=ws://localhost:8000
"@ | Out-File -FilePath $envPath -Encoding UTF8
        
        Write-Color "Archivo .env creado. Edítalo con tus configuraciones." Green
        Write-Color "Importante: ANPR_TOKEN, puertos hardware, contraseñas" Yellow
        return $true
    }
    return $false
}

function Load-EnvFile {
    $envPath = Join-Path $ProjectDir ".env"
    if (Test-Path $envPath) {
        Get-Content $envPath | ForEach-Object {
            if ($_ -match '^([^#=]+)=(.*)$') {
                $key = $matches[1].Trim()
                $value = $matches[2].Trim()
                [Environment]::SetEnvironmentVariable($key, $value, "Process")
            }
        }
    }
}

Check-Docker

if ($Stop) {
    Write-Color "Deteniendo servicios..." Yellow
    docker compose down
    exit 0
}

if ($Restart) {
    Write-Color "Reiniciando servicios..." Yellow
    docker compose restart
    exit 0
}

if ($Logs) {
    if ($Service) {
        docker compose logs -f $Service
    } else {
        docker compose logs -f
    }
    exit 0
}

$envCreated = Create-EnvFile
if ($envCreated) {
    Write-Color "Por favor edita el archivo .env y vuelve a ejecutar el script" Yellow
    exit 0
}

Load-EnvFile

$composeArgs = @("up")
if ($Build) { $composeArgs += "--build" }
if ($NoCache) { $composeArgs += "--no-cache" }
if ($Detach -or -not $Build) { $composeArgs += "-d" }
if ($Service) { $composeArgs += $Service }

Write-Color "Iniciando servicios..." Green
docker compose @composeArgs

if ($Detach -or -not $Build) {
    Write-Color "Esperando servicios..." Yellow
    Start-Sleep -Seconds 15
    
    Write-Color "Ejecutando migraciones..." Yellow
    docker compose exec -T backend alembic upgrade head 2>$null
    
    Write-Color "Verificando servicios..." Yellow
    Start-Sleep -Seconds 5
    
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:8000/api/v1/health" -TimeoutSec 10 -ErrorAction Stop
        Write-Color "✓ Backend API funcionando en http://localhost:8000" Green
    } catch {
        Write-Color "✗ Backend API no responde" Red
    }
    
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3000" -TimeoutSec 10 -ErrorAction Stop
        Write-Color "✓ Admin Dashboard funcionando en http://localhost:3000" Green
    } catch {
        Write-Color "✗ Admin Dashboard no responde" Red
    }
    
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:3001" -TimeoutSec 10 -ErrorAction Stop
        Write-Color "✓ User App funcionando en http://localhost:3001" Green
    } catch {
        Write-Color "✗ User App no responde" Red
    }
    
    Write-Color "=== Despliegue completado ===" Green
    Write-Color "Credenciales por defecto:" Yellow
    Write-Color "  Email: admin@parking.local" Yellow
    Write-Color "  Password: admin123" Yellow
    Write-Color "¡Cambia la contraseña en el primer inicio de sesión!" Yellow
}