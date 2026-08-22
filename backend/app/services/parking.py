from datetime import datetime, timedelta
from typing import Optional, List
from decimal import Decimal
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func, and_, or_
from sqlalchemy.orm import selectinload

from app.models import (
    Ticket, Vehicle, ParkingSpot, Tariff, Payment, Subscription,
    TicketStatus, PaymentMethod, VehicleType, User
)
from app.schemas import TicketCreate, TicketExit, PaymentCreate
from app.hardware.manager import get_hardware_manager, TicketData


class ParkingService:
    def __init__(self, db: AsyncSession):
        self.db = db
    
    async def create_ticket(
        self,
        ticket_data: TicketCreate,
        plate: str,
        entry_method: str = "manual"
    ) -> Ticket:
        vehicle = await self._get_or_create_vehicle(plate)
        
        spot = None
        if ticket_data.spot_id:
            spot = await self._get_available_spot(ticket_data.spot_id)
            if spot:
                spot.is_occupied = True
        
        ticket_number = self._generate_ticket_number()
        
        ticket = Ticket(
            ticket_number=ticket_number,
            vehicle_id=vehicle.id,
            spot_id=spot.id if spot else None,
            entry_time=datetime.utcnow(),
            status=TicketStatus.ACTIVE,
            entry_method=entry_method,
            entry_plate_image=ticket_data.entry_plate_image
        )
        
        self.db.add(ticket)
        await self.db.commit()
        await self.db.refresh(ticket)
        
        hardware = await get_hardware_manager()
        await hardware.process_entry(
            plate=plate,
            ticket_number=ticket_number,
            spot_number=spot.spot_number if spot else None,
            vehicle_type=vehicle.vehicle_type.value if vehicle.vehicle_type else None
        )
        
        return ticket
    
    async def exit_ticket(self, ticket_id: int, exit_data: TicketExit) -> Ticket:
        result = await self.db.execute(
            select(Ticket)
            .options(selectinload(Ticket.vehicle), selectinload(Ticket.spot))
            .where(Ticket.id == ticket_id)
        )
        ticket = result.scalar_one_or_none()
        
        if not ticket:
            raise ValueError("Ticket not found")
        
        if ticket.status != TicketStatus.ACTIVE:
            raise ValueError(f"Ticket is not active: {ticket.status}")
        
        ticket.exit_time = datetime.utcnow()
        ticket.status = TicketStatus.EXITED
        ticket.exit_method = exit_data.exit_method
        ticket.exit_plate_image = exit_data.exit_plate_image
        
        if ticket.spot:
            ticket.spot.is_occupied = False
        
        await self.db.commit()
        await self.db.refresh(ticket)
        
        hardware = await get_hardware_manager()
        await hardware.process_exit("exit")
        
        return ticket
    
    async def calculate_fee(self, ticket: Ticket) -> Decimal:
        tariff = await self._get_applicable_tariff(ticket.vehicle.vehicle_type)
        if not tariff:
            return Decimal("0.00")
        
        duration = ticket.exit_time - ticket.entry_time if ticket.exit_time else datetime.utcnow() - ticket.entry_time
        total_minutes = int(duration.total_seconds() / 60)
        
        if total_minutes <= tariff.free_minutes:
            return Decimal("0.00")
        
        billable_minutes = total_minutes - tariff.free_minutes
        billable_hours = (billable_minutes + 59) // 60
        
        if billable_hours >= tariff.max_daily_hours and tariff.price_per_day:
            return tariff.price_per_day
        
        hourly_rate = tariff.price_per_hour
        return Decimal(str(hourly_rate)) * billable_hours
    
    async def process_payment(
        self,
        ticket_id: int,
        payment_data: PaymentCreate,
        user_id: int
    ) -> Payment:
        ticket = await self._get_ticket_with_relations(ticket_id)
        
        if ticket.status == TicketStatus.PAID:
            raise ValueError("Ticket already paid")
        
        amount = await self.calculate_fee(ticket)
        if payment_data.amount != float(amount):
            raise ValueError(f"Invalid amount. Expected: {amount}")
        
        payment = Payment(
            ticket_id=ticket.id,
            user_id=user_id,
            amount=amount,
            method=payment_data.method,
            transaction_id=payment_data.transaction_id,
            status="completed",
            paid_at=datetime.utcnow()
        )
        
        ticket.status = TicketStatus.PAID
        
        self.db.add(payment)
        await self.db.commit()
        await self.db.refresh(payment)
        
        return payment
    
    async def get_active_tickets(self, vehicle_id: Optional[int] = None) -> List[Ticket]:
        query = select(Ticket).options(
            selectinload(Ticket.vehicle),
            selectinload(Ticket.spot)
        ).where(Ticket.status == TicketStatus.ACTIVE)
        
        if vehicle_id:
            query = query.where(Ticket.vehicle_id == vehicle_id)
        
        result = await self.db.execute(query.order_by(Ticket.entry_time.desc()))
        return result.scalars().all()
    
    async def get_ticket_by_plate(self, plate: str) -> Optional[Ticket]:
        result = await self.db.execute(
            select(Ticket)
            .options(selectinload(Ticket.vehicle), selectinload(Ticket.spot))
            .join(Vehicle)
            .where(
                Vehicle.plate == plate.upper(),
                Ticket.status == TicketStatus.ACTIVE
            )
        )
        return result.scalar_one_or_none()
    
    async def get_dashboard_stats(self) -> dict:
        total_spots = await self.db.scalar(select(func.count(ParkingSpot.id)))
        occupied_spots = await self.db.scalar(
            select(func.count(ParkingSpot.id)).where(ParkingSpot.is_occupied == True)
        )
        
        today = datetime.utcnow().date()
        today_start = datetime.combine(today, datetime.min.time())
        
        active_tickets = await self.db.scalar(
            select(func.count(Ticket.id)).where(Ticket.status == TicketStatus.ACTIVE)
        )
        
        today_revenue = await self.db.scalar(
            select(func.coalesce(func.sum(Payment.amount), 0))
            .where(Payment.paid_at >= today_start)
        ) or 0
        
        today_entries = await self.db.scalar(
            select(func.count(Ticket.id))
            .where(Ticket.entry_time >= today_start)
        ) or 0
        
        today_exits = await self.db.scalar(
            select(func.count(Ticket.id))
            .where(Ticket.exit_time >= today_start)
        ) or 0
        
        return {
            "total_spots": total_spots or 0,
            "occupied_spots": occupied_spots or 0,
            "free_spots": (total_spots or 0) - (occupied_spots or 0),
            "active_tickets": active_tickets or 0,
            "today_revenue": float(today_revenue),
            "today_entries": today_entries,
            "today_exits": today_exits
        }
    
    async def _get_or_create_vehicle(self, plate: str) -> Vehicle:
        plate = plate.upper().replace(" ", "")
        result = await self.db.execute(select(Vehicle).where(Vehicle.plate == plate))
        vehicle = result.scalar_one_or_none()
        
        if not vehicle:
            vehicle = Vehicle(plate=plate, vehicle_type=VehicleType.CAR)
            self.db.add(vehicle)
            await self.db.flush()
        
        return vehicle
    
    async def _get_available_spot(self, spot_id: int) -> Optional[ParkingSpot]:
        result = await self.db.execute(
            select(ParkingSpot).where(
                ParkingSpot.id == spot_id,
                ParkingSpot.is_occupied == False
            )
        )
        return result.scalar_one_or_none()
    
    async def _get_applicable_tariff(self, vehicle_type: VehicleType) -> Optional[Tariff]:
        result = await self.db.execute(
            select(Tariff)
            .where(
                Tariff.vehicle_type == vehicle_type,
                Tariff.is_active == True
            )
            .order_by(Tariff.price_per_hour)
        )
        return result.scalar_one_or_none()
    
    async def _get_ticket_with_relations(self, ticket_id: int) -> Ticket:
        result = await self.db.execute(
            select(Ticket)
            .options(selectinload(Ticket.vehicle), selectinload(Ticket.spot))
            .where(Ticket.id == ticket_id)
        )
        ticket = result.scalar_one_or_none()
        if not ticket:
            raise ValueError("Ticket not found")
        return ticket
    
    def _generate_ticket_number(self) -> str:
        now = datetime.utcnow()
        return f"PK{now.strftime('%Y%m%d%H%M%S')}"