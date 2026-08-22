-- Initial database setup for parking system
-- This runs automatically when PostgreSQL container starts

-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Insert default tariffs
INSERT INTO tariffs (name, vehicle_type, price_per_hour, price_per_day, price_per_month, free_minutes, max_daily_hours, is_active)
VALUES 
    ('Auto - Hora', 'car', 20.00, 150.00, 3000.00, 15, 24, true),
    ('Auto - Día completo', 'car', 150.00, 150.00, 3000.00, 0, 24, true),
    ('Moto - Hora', 'motorcycle', 10.00, 80.00, 1500.00, 15, 24, true),
    ('Camión - Hora', 'truck', 40.00, 300.00, 6000.00, 15, 24, true),
    ('Autobús - Hora', 'bus', 50.00, 400.00, 8000.00, 15, 24, true)
ON CONFLICT DO NOTHING;

-- Insert default system config
INSERT INTO system_config (key, value, description)
VALUES 
    ('parking_name', 'Estacionamiento Privado', 'Nombre del estacionamiento'),
    ('ticket_prefix', 'PK', 'Prefijo para números de ticket'),
    ('currency', 'MXN', 'Moneda para pagos'),
    ('timezone', 'America/Mexico_City', 'Zona horaria'),
    ('anpr_enabled', 'true', 'Habilitar reconocimiento de placas'),
    ('rfid_enabled', 'true', 'Habilitar lectores RFID'),
    ('barrier_auto_close_seconds', '10', 'Segundos para cierre automático de barrera')
ON CONFLICT (key) DO NOTHING;

-- Create default admin user (password: admin123)
-- This will be created by the application on first run