#!/bin/bash
set -e

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_DIR"

echo -e "${GREEN}=== Parking System - Despliegue On-Premise ===${NC}"

# Verificar Docker
if ! command -v docker &> /dev/null; then
    echo -e "${RED}Docker no está instalado${NC}"
    exit 1
fi

if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo -e "${RED}Docker Compose no está instalado${NC}"
    exit 1
fi

# Crear archivo .env si no existe
if [ ! -f .env ]; then
    echo -e "${YELLOW}Creando archivo .env desde plantilla...${NC}"
    cat > .env << EOF
# Database
DB_PASSWORD=$(openssl rand -base64 32)
POSTGRES_DB=parking
POSTGRES_USER=parking_user

# Redis
REDIS_PASSWORD=$(openssl rand -base64 32)

# Security
SECRET_KEY=$(openssl rand -base64 64)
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
EOF
    echo -e "${GREEN}Archivo .env creado. Por favor edítalo con tus configuraciones.${NC}"
    echo -e "${YELLOW}Especialmente: ANPR_TOKEN, puertos hardware, contraseñas${NC}"
    exit 0
fi

# Cargar variables de entorno
source .env

echo -e "${GREEN}Iniciando servicios...${NC}"

# Construir e iniciar
docker compose up -d --build

# Esperar a que la base de datos esté lista
echo -e "${YELLOW}Esperando base de datos...${NC}"
sleep 10

# Ejecutar migraciones
echo -e "${YELLOW}Ejecutando migraciones...${NC}"
docker compose exec -T backend alembic upgrade head

# Verificar salud de los servicios
echo -e "${YELLOW}Verificando servicios...${NC}"
sleep 5

if curl -f http://localhost:8000/api/v1/health > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend API funcionando en http://localhost:8000${NC}"
else
    echo -e "${RED}✗ Backend API no responde${NC}"
fi

if curl -f http://localhost:3000 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Admin Dashboard funcionando en http://localhost:3000${NC}"
else
    echo -e "${RED}✗ Admin Dashboard no responde${NC}"
fi

if curl -f http://localhost:3001 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ User App funcionando en http://localhost:3001${NC}"
else
    echo -e "${RED}✗ User App no responde${NC}"
fi

echo -e "${GREEN}=== Despliegue completado ===${NC}"
echo -e "${YELLOW}Credenciales por defecto:${NC}"
echo -e "  Email: admin@parking.local"
echo -e "  Password: admin123"
echo -e "${YELLOW}¡Cambia la contraseña en el primer inicio de sesión!${NC}"