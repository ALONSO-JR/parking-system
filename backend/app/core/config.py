from pydantic_settings import BaseSettings
from typing import Optional
import os


class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql://parking_user:parking_secure_2024@localhost:5432/parking"
    REDIS_URL: str = "redis://:redis_secure_2024@localhost:6379/0"
    SECRET_KEY: str = "your-super-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    
    GPIO_CHIP: str = "gpiochip0"
    BARRIER_ENTRY_PIN: int = 17
    BARRIER_EXIT_PIN: int = 27
    BARRIER_PULSE_DURATION: float = 0.5
    
    PRINTER_PORT: str = "/dev/usb/lp0"
    PRINTER_BAUDRATE: int = 9600
    
    RFID_PORT: str = "/dev/ttyUSB0"
    RFID_BAUDRATE: int = 9600
    RFID_TIMEOUT: float = 1.0
    
    ANPR_URL: str = "http://localhost:8080"
    ANPR_TOKEN: Optional[str] = None
    
    LOG_LEVEL: str = "INFO"
    LOG_FORMAT: str = "json"
    
    CORS_ORIGINS: list[str] = ["http://localhost:3000", "http://localhost:3001", "http://localhost:8000"]
    
    class Config:
        env_file = ".env"
        case_sensitive = True


settings = Settings()