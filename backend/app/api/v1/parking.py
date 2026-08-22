from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from app.api.deps import get_parking_service, get_current_active_user, require_role
from app.schemas import TicketCreate, TicketExit, TicketResponse, PaymentCreate, PaymentResponse, DashboardStats
from app.services.parking import ParkingService
from app.models import User, UserRole, TicketStatus


router = APIRouter(prefix="/parking", tags=["parking"])


class PlateEntryRequest(BaseModel):
    plate: str
    spot_id: Optional[int] = None
    entry_method: str = "anpr"
    entry_plate_image: Optional[str] = None


@router.post("/entry", response_model=TicketResponse, status_code=status.HTTP_201_CREATED)
async def vehicle_entry(
    request: PlateEntryRequest,
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    ticket_data = TicketCreate(
        vehicle_id=0,
        spot_id=request.spot_id,
        entry_method=request.entry_method,
        entry_plate_image=request.entry_plate_image
    )
    ticket = await parking_service.create_ticket(ticket_data, request.plate, request.entry_method)
    return ticket


@router.post("/exit/{ticket_id}", response_model=TicketResponse)
async def vehicle_exit(
    ticket_id: int,
    exit_data: TicketExit,
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    try:
        ticket = await parking_service.exit_ticket(ticket_id, exit_data)
        return ticket
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/exit-by-plate/{plate}", response_model=TicketResponse)
async def vehicle_exit_by_plate(
    plate: str,
    exit_data: TicketExit,
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    ticket = await parking_service.get_ticket_by_plate(plate)
    if not ticket:
        raise HTTPException(status_code=404, detail="No active ticket found for this plate")
    
    return await parking_service.exit_ticket(ticket.id, exit_data)


@router.get("/active", response_model=List[TicketResponse])
async def get_active_tickets(
    vehicle_id: Optional[int] = None,
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(get_current_active_user)
):
    if current_user.role == UserRole.USER and vehicle_id is None:
        raise HTTPException(status_code=400, detail="vehicle_id required for users")
    
    return await parking_service.get_active_tickets(vehicle_id)


@router.get("/ticket/{ticket_id}", response_model=TicketResponse)
async def get_ticket(
    ticket_id: int,
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(get_current_active_user)
):
    from sqlalchemy import select
    from app.models import Ticket
    from sqlalchemy.orm import selectinload
    
    result = await parking_service.db.execute(
        select(Ticket)
        .options(selectinload(Ticket.vehicle), selectinload(Ticket.spot))
        .where(Ticket.id == ticket_id)
    )
    ticket = result.scalar_one_or_none()
    
    if not ticket:
        raise HTTPException(status_code=404, detail="Ticket not found")
    
    return ticket


@router.post("/payment", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
async def process_payment(
    payment_data: PaymentCreate,
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    try:
        payment = await parking_service.process_payment(
            payment_data.ticket_id,
            payment_data,
            current_user.id
        )
        return payment
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/stats", response_model=DashboardStats)
async def get_dashboard_stats(
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.OPERATOR))
):
    return await parking_service.get_dashboard_stats()


@router.get("/spots")
async def get_parking_spots(
    parking_service: ParkingService = Depends(get_parking_service),
    current_user: User = Depends(get_current_active_user)
):
    from sqlalchemy import select
    from app.models import ParkingSpot
    
    result = await parking_service.db.execute(
        select(ParkingSpot).order_by(ParkingSpot.floor, ParkingSpot.spot_number)
    )
    spots = result.scalars().all()
    return spots