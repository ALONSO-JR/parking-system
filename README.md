# Parking System - On-Premise

Sistema completo de gestión de estacionamiento privado diseñado para ejecución local (on-premise) con soporte para hardware físico.

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Compose Stack                       │
├─────────────┬─────────────┬─────────────┬───────────────────┤
│  PostgreSQL │    Redis    │   Backend   │     Frontend      │
│   (DB)      │  (Cache)    │  (FastAPI)  │  Admin + User App │
└─────────────┴─────────────┴─────────────┴───────────────────┘
       │                                      │
       ▼                                      ▼
┌─────────────────────┐              ┌─────────────────┐
│  Hardware Layer     │              │   Nginx (Prod)  │
│  - GPIO Barreras    │              │   SSL/Proxy     │
│  - RFID Readers     │              └─────────────────┘
│  - ANPR Cameras     │
│  - ESC/POS Printer  │
└─────────────────────┘
```

## 🚀 Inicio Rápido

### Requisitos
- Docker 24+ y Docker Compose 2+
- Linux (recomendado) / Windows con WSL2 / macOS
- Para hardware físico: Raspberry Pi 4 / PC Industrial con GPIO

### Despliegue Automático

**Linux/macOS:**
```bash
chmod +x scripts/deploy.sh
./scripts/deploy.sh
```

**Windows PowerShell:**
```powershell
.\scripts\deploy.ps1 -Build -Detach
```

### Despliegue Manual

```bash
# 1. Copiar configuración
cp .env.example .env
# Editar .env con tus valores

# 2. Construir e iniciar
docker compose up -d --build

# 3. Verificar
docker compose logs -f backend
```

## 🌐 Accesos

| Servicio | Puerto | Descripción |
|----------|--------|-------------|
| Admin Dashboard | 3000 | Panel de administración |
| User App (PWA) | 3001 | App para usuarios móviles |
| Backend API | 8000 | API REST + WebSocket |
| API Docs | 8000/docs | Documentación Swagger |
| ANPR | 8080 | Reconocimiento de placas (opcional) |

**Credenciales por defecto:**
- Email: `admin@parking.local`
- Password: `admin123`

> ⚠️ **Cambia la contraseña en el primer inicio de sesión**

## 🔧 Configuración Hardware

### Barreras (GPIO)
```env
GPIO_CHIP=gpiochip0
BARRIER_ENTRY_PIN=17
BARRIER_EXIT_PIN=27
BARRIER_PULSE_DURATION=0.5
```

Conecta relés a los pines GPIO indicados. El sistema envía un pulso de 500ms para abrir.

### Lectores RFID (Serie/USB)
```env
RFID_PORT=/dev/ttyUSB0
RFID_BAUDRATE=9600
RFID_TIMEOUT=1.0
```

Soporta lectores que envían el tag ID terminado en `\r\n`.

### Impresora ESC/POS
```env
PRINTER_PORT=/dev/usb/lp0
# O red:
# PRINTER_CONNECTION_TYPE=network
# PRINTER_NETWORK_HOST=192.168.1.100
# PRINTER_NETWORK_PORT=9100
```

Compatible con Epson TM-T88V y similares.

### ANPR (Reconocimiento de Placas)
```env
ANPR_URL=http://anpr:8080
ANPR_TOKEN=tu_token_plate_recognizer
ANPR_REGIONS=es,mx,ar,cl,co,pe
```

Usa [Plate Recognizer](https://platerecognizer.com/) o servicio compatible.

## 📱 Funcionalidades

### Panel Admin (Desktop)
- 📊 Dashboard en tiempo real
- 🚗 Gestión de vehículos y placas
- 🎫 Control de entradas/salidas
- 💰 Tarifas por tipo de vehículo
- 📋 Suscripciones mensuales
- 🖨️ Control de hardware (barreras, impresora, RFID)
- 📈 Reportes y estadísticas

### App Usuario (PWA Móvil)
- 🏠 Vista de estado actual
- 🚗 Mis vehículos registrados
- 🎫 Tickets activos e historial
- 💳 Suscripciones y pagos
- 🔔 Notificaciones push
- 🌙 Modo oscuro
- 📲 Instalable como app nativa

## 🛠️ Desarrollo

### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```

### Frontend Admin
```bash
cd frontend/admin-dashboard
npm install
npm run dev
```

### Frontend User App
```bash
cd frontend/user-app
npm install
npm run dev
```

## 📦 Estructura del Proyecto

```
parking-system/
├── backend/                 # FastAPI Backend
│   ├── app/
│   │   ├── api/            # Endpoints REST
│   │   ├── core/           # Config, DB, Security
│   │   ├── models/         # SQLAlchemy Models
│   │   ├── schemas/        # Pydantic Schemas
│   │   ├── services/       # Business Logic
│   │   └── hardware/       # GPIO, RFID, ANPR, Printer
│   ├── Dockerfile
│   └── requirements.txt
├── frontend/
│   ├── admin-dashboard/    # React + Vite + TS (Admin)
│   └── user-app/           # React + Vite + TS + PWA (User)
├── docker/
│   └── nginx.conf          # Reverse Proxy Config
├── scripts/
│   ├── deploy.sh           # Linux/macOS Deploy
│   └── deploy.ps1          # Windows Deploy
├── config/                 # Config files
├── docker-compose.yml
├── .env.example
└── README.md
```

## 🔒 Seguridad

- Autenticación JWT con refresh tokens
- Roles: Admin, Operador, Usuario
- Rate limiting en API
- CORS configurado
- Headers de seguridad (Helmet-like)
- Contraseñas con bcrypt
- Variables sensibles en .env

## 📊 API Endpoints Principales

```
POST   /api/v1/auth/login           # Login
GET    /api/v1/auth/me              # Usuario actual

GET    /api/v1/vehicles             # Listar vehículos
POST   /api/v1/vehicles             # Crear vehículo
PUT    /api/v1/vehicles/{id}        # Actualizar vehículo

POST   /api/v1/parking/entry        # Registrar entrada
POST   /api/v1/parking/exit/{id}    # Registrar salida
POST   /api/v1/parking/payment      # Procesar pago
GET    /api/v1/parking/stats        # Estadísticas dashboard

GET    /api/v1/tariffs              # Listar tarifas
POST   /api/v1/tariffs              # Crear tarifa

GET    /api/v1/subscriptions        # Listar suscripciones
POST   /api/v1/subscriptions        # Crear suscripción

GET    /api/v1/hardware/status      # Estado hardware
POST   /api/v1/hardware/barrier     # Control barreras
POST   /api/v1/hardware/anpr/recognize  # Reconocer placa
```

## 🐳 Docker Compose Profiles

```bash
# Desarrollo (por defecto)
docker compose up -d

# Con ANPR
docker compose --profile anpr up -d

# Producción con Nginx + SSL
docker compose --profile production up -d
```

## 📝 Licencia

MIT License - Uso libre para proyectos privados y comerciales.

## 🤝 Soporte

Para soporte técnico o consultas:
- Revisa los logs: `docker compose logs -f backend`
- Verifica healthcheck: `curl http://localhost:8000/api/v1/health`
- Documentación API: `http://localhost:8000/docs`