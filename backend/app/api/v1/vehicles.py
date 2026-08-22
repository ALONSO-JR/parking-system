from typing import List
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import get_vehicle_service, get_current_active_user, require_role
from app.schemas import VehicleCreate, VehicleUpdate, VehicleResponse
from app.services.vehicle import VehicleService
from app.models import User, UserRole


router = APIRouter(prefix="/vehicles", tags=["vehicles"])


@router.post("", response_model=VehicleResponse, status_code=status.HTTP_201_CREATED)
async def create_vehicle(
    vehicle_data: VehicleCreate,
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(get_current_active_user)
):
    vehicle = await vehicle_service.create(vehicle_data, current_user.id)
    return vehicle


@router.get("", response_model=List[VehicleResponse])
async def list_vehicles(
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role == UserRole.ADMIN:
        result = await vehicle_service.db.execute(
            select(Vehicle).order_by(Vehicle.created_at.desc())
        )
        return result.scalars().all()
    return await vehicle_service.get_user_vehicles(current_user.id)


@router.get("/search", response_model=List[VehicleResponse])
async def search_vehicles(
    q: str = Query(..., min_length=1),
    limit: int = Query(20, le=100),
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    return await vehicle_service.search(q, limit)


@router.get("/stats")
async def get_vehicle_stats(
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(require_role(UserRole.ADMIN))
):
    return await vehicle_service.get_stats()


@router.get("/{vehicle_id}", response_model=VehicleResponse)
async def get_vehicle(
    vehicle_id: int,
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(get_current_active_user)
):
    vehicle = await vehicle_service.get_by_id(vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    if current_user.role != UserRole.ADMIN and vehicle.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return vehicle


@router.put("/{vehicle_id}", response_model=VehicleResponse)
async def update_vehicle(
    vehicle_id: int,
    vehicle_data: VehicleUpdate,
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(get_current_active_user)
):
    vehicle = await vehicle_service.get_by_id(vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    if current_user.role != UserRole.ADMIN and vehicle.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return await vehicle_service.update(vehicle_id, vehicle_data)


@router.delete("/{vehicle_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vehicle(
    vehicle_id: int,
    vehicle_service: VehicleService = Depends(get_vehicle_service),
    current_user: User = Depends(get_current_active_user)
):
    vehicle = await vehicle_service.get_by_id(vehicle_id)
    if not vehicle:
        raise HTTPException(status_code=404, detail="Vehicle not found")
    
    if current_user.role != UserRole.ADMIN and vehicle.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await vehicle_service.delete(vehicle_id)


from sqlalchemy import select
from app.models import Vehicle