#!/bin/bash
set -e

echo "🔧 Setting up Parking System development environment..."

# Backend
cd /workspaces/parking-system/backend
python -m venv venv
source venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
cp -n .env.example .env 2>/dev/null || true

# Frontend Admin
cd /workspaces/parking-system/frontend/admin-dashboard
npm install

# Frontend User App
cd /workspaces/parking-system/frontend/user-app
npm install

echo "✅ Setup complete!"
echo "Run: docker compose up -d (in terminal) to start all services"