from typing import List, Optional
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.models import Tariff, Subscription, Vehicle, VehicleType
from app.schemas import TariffCreate, TariffUpdate, SubscriptionCreate


class TariffService:
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create(self, tariff_data: TariffCreate) -> Tariff:
        tariff = Tariff(**tariff_data.model_dump())
        self.db.add(tariff)
        await self.db.commit()
        await self.db.refresh(tariff)
        return tariff
    
    async def get_all(self, active_only: bool = False) -> List[Tariff]:
        query = select(Tariff).order_by(Tariff.vehicle_type, Tariff.price_per_hour)
        if active_only:
            query = query.where(Tariff.is_active == True)
        result = await self.db.execute(query)
        return result.scalars().all()
    
    async def get_by_id(self, tariff_id: int) -> Optional[Tariff]:
        result = await self.db.execute(select(Tariff).where(Tariff.id == tariff_id))
        return result.scalar_one_or_none()
    
    async def update(self, tariff_id: int, tariff_data: TariffUpdate) -> Optional[Tariff]:
        tariff = await self.get_by_id(tariff_id)
        if not tariff:
            return None
        
        for field, value in tariff_data.model_dump(exclude_unset=True).items():
            setattr(tariff, field, value)
        
        await self.db.commit()
        await self.db.refresh(tariff)
        return tariff
    
    async def delete(self, tariff_id: int) -> bool:
        tariff = await self.get_by_id(tariff_id)
        if not tariff:
            return False
        
        await self.db.delete(tariff)
        await self.db.commit()
        return True
    
    async def get_by_vehicle_type(self, vehicle_type: VehicleType) -> List[Tariff]:
        result = await self.db.execute(
            select(Tariff)
            .where(Tariff.vehicle_type == vehicle_type, Tariff.is_active == True)
            .order_by(Tariff.price_per_hour)
        )
        return result.scalars().all()


class SubscriptionService:
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create(self, sub_data: SubscriptionCreate) -> Subscription:
        subscription = Subscription(**sub_data.model_dump())
        self.db.add(subscription)
        await self.db.commit()
        await self.db.refresh(subscription)
        return subscription
    
    async def get_user_subscriptions(self, user_id: int) -> List[Subscription]:
        result = await self.db.execute(
            select(Subscription)
            .options(selectinload(Subscription.tariff), selectinload(Subscription.vehicle))
            .where(Subscription.user_id == user_id)
            .order_by(Subscription.created_at.desc())
        )
        return result.scalars().all()
    
    async def get_vehicle_active_subscription(self, vehicle_id: int) -> Optional[Subscription]:
        from datetime import datetime
        now = datetime.utcnow()
        result = await self.db.execute(
            select(Subscription)
            .where(
                Subscription.vehicle_id == vehicle_id,
                Subscription.is_active == True,
                Subscription.start_date <= now,
                Subscription.end_date >= now
            )
        )
        return result.scalar_one_or_none()
    
    async def cancel(self, subscription_id: int) -> bool:
        result = await self.db.execute(select(Subscription).where(Subscription.id == subscription_id))
        subscription = result.scalar_one_or_none()
        if not subscription:
            return False
        
        subscription.is_active = False
        await self.db.commit()
        return True
    
    async def check_access(self, plate: str) -> bool:
        vehicle = await self.db.execute(select(Vehicle).where(Vehicle.plate == plate.upper()))
        vehicle = vehicle.scalar_one_or_none()
        
        if not vehicle:
            return False
        
        subscription = await self.get_vehicle_active_subscription(vehicle.id)
        return subscription is not None