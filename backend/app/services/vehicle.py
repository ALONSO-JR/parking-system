from typing import List, Optional
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func
from sqlalchemy.orm import selectinload

from app.models import Vehicle, User, VehicleType
from app.schemas import VehicleCreate, VehicleUpdate


class VehicleService:
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create(self, vehicle_data: VehicleCreate, owner_id: int) -> Vehicle:
        vehicle = Vehicle(**vehicle_data.model_dump(), owner_id=owner_id)
        self.db.add(vehicle)
        await self.db.commit()
        await self.db.refresh(vehicle)
        return vehicle
    
    async def get_user_vehicles(self, user_id: int) -> List[Vehicle]:
        result = await self.db.execute(
            select(Vehicle)
            .where(Vehicle.owner_id == user_id)
            .order_by(Vehicle.created_at.desc())
        )
        return result.scalars().all()
    
    async def get_by_id(self, vehicle_id: int) -> Optional[Vehicle]:
        result = await self.db.execute(
            select(Vehicle)
            .options(selectinload(Vehicle.owner))
            .where(Vehicle.id == vehicle_id)
        )
        return result.scalar_one_or_none()
    
    async def get_by_plate(self, plate: str) -> Optional[Vehicle]:
        result = await self.db.execute(
            select(Vehicle).where(Vehicle.plate == plate.upper())
        )
        return result.scalar_one_or_none()
    
    async def update(self, vehicle_id: int, vehicle_data: VehicleUpdate) -> Optional[Vehicle]:
        vehicle = await self.get_by_id(vehicle_id)
        if not vehicle:
            return None
        
        for field, value in vehicle_data.model_dump(exclude_unset=True).items():
            setattr(vehicle, field, value)
        
        await self.db.commit()
        await self.db.refresh(vehicle)
        return vehicle
    
    async def delete(self, vehicle_id: int) -> bool:
        vehicle = await self.get_by_id(vehicle_id)
        if not vehicle:
            return False
        
        await self.db.delete(vehicle)
        await self.db.commit()
        return True
    
    async def search(self, query: str, limit: int = 20) -> List[Vehicle]:
        result = await self.db.execute(
            select(Vehicle)
            .where(Vehicle.plate.ilike(f"%{query.upper()}%"))
            .limit(limit)
        )
        return result.scalars().all()
    
    async def get_stats(self) -> dict:
        total = await self.db.scalar(select(func.count(Vehicle.id)))
        by_type = await self.db.execute(
            select(Vehicle.vehicle_type, func.count(Vehicle.id))
            .group_by(Vehicle.vehicle_type)
        )
        return {
            "total": total or 0,
            "by_type": {vt.value: count for vt, count in by_type.all()}
        }