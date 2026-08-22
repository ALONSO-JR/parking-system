from typing import AsyncGenerator
from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import get_current_active_user, require_role
from app.hardware.manager import get_hardware_manager
from app.services import (
    ParkingService,
    TariffService,
    SubscriptionService,
    VehicleService,
    AuthService
)


async def get_parking_service(db: AsyncSession = Depends(get_db)) -> ParkingService:
    return ParkingService(db)


async def get_tariff_service(db: AsyncSession = Depends(get_db)) -> TariffService:
    return TariffService(db)


async def get_subscription_service(db: AsyncSession = Depends(get_db)) -> SubscriptionService:
    return SubscriptionService(db)


async def get_vehicle_service(db: AsyncSession = Depends(get_db)) -> VehicleService:
    return VehicleService(db)


async def get_auth_service(db: AsyncSession = Depends(get_db)) -> AuthService:
    return AuthService(db)


__all__ = [
    "get_parking_service",
    "get_tariff_service",
    "get_subscription_service",
    "get_vehicle_service",
    "get_auth_service",
    "get_current_active_user",
    "require_role",
    "get_hardware_manager",
]