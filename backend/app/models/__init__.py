from sqlalchemy import (
    Column, Integer, String, DateTime, Boolean, ForeignKey, Enum, 
    Numeric, Text, Index, UniqueConstraint, func
)
from sqlalchemy.orm import relationship, declarative_base
from datetime import datetime
import enum

Base = declarative_base()


class UserRole(str, enum.Enum):
    ADMIN = "admin"
    OPERATOR = "operator"
    USER = "user"


class VehicleType(str, enum.Enum):
    CAR = "car"
    MOTORCYCLE = "motorcycle"
    TRUCK = "truck"
    BUS = "bus"
    OTHER = "other"


class TicketStatus(str, enum.Enum):
    ACTIVE = "active"
    PAID = "paid"
    EXITED = "exited"
    CANCELLED = "cancelled"
    LOST = "lost"


class PaymentMethod(str, enum.Enum):
    CASH = "cash"
    CARD = "card"
    MOBILE = "mobile"
    SUBSCRIPTION = "subscription"
    FREE = "free"


class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255))
    role = Column(Enum(UserRole), default=UserRole.USER, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    vehicles = relationship("Vehicle", back_populates="owner")
    subscriptions = relationship("Subscription", back_populates="user")
    payments = relationship("Payment", back_populates="user")


class Vehicle(Base):
    __tablename__ = "vehicles"
    
    id = Column(Integer, primary_key=True, index=True)
    plate = Column(String(20), unique=True, index=True, nullable=False)
    vehicle_type = Column(Enum(VehicleType), default=VehicleType.CAR)
    brand = Column(String(100))
    model = Column(String(100))
    color = Column(String(50))
    owner_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    rfid_tag = Column(String(50), unique=True, index=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    owner = relationship("User", back_populates="vehicles")
    tickets = relationship("Ticket", back_populates="vehicle")
    subscriptions = relationship("Subscription", back_populates="vehicle")


class ParkingSpot(Base):
    __tablename__ = "parking_spots"
    
    id = Column(Integer, primary_key=True, index=True)
    spot_number = Column(String(20), unique=True, index=True, nullable=False)
    floor = Column(Integer, default=0)
    zone = Column(String(50))
    vehicle_type = Column(Enum(VehicleType), default=VehicleType.CAR)
    is_occupied = Column(Boolean, default=False)
    is_reserved = Column(Boolean, default=False)
    is_disabled = Column(Boolean, default=False)
    sensor_id = Column(String(50), unique=True)
    created_at = Column(DateTime, default=func.now())
    
    tickets = relationship("Ticket", back_populates="spot")


class Ticket(Base):
    __tablename__ = "tickets"
    
    id = Column(Integer, primary_key=True, index=True)
    ticket_number = Column(String(30), unique=True, index=True, nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    spot_id = Column(Integer, ForeignKey("parking_spots.id"))
    entry_time = Column(DateTime, default=func.now(), nullable=False)
    exit_time = Column(DateTime, nullable=True)
    status = Column(Enum(TicketStatus), default=TicketStatus.ACTIVE, nullable=False)
    entry_method = Column(String(20))
    exit_method = Column(String(20))
    entry_plate_image = Column(String(500))
    exit_plate_image = Column(String(500))
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())
    
    vehicle = relationship("Vehicle", back_populates="tickets")
    spot = relationship("ParkingSpot", back_populates="tickets")
    payments = relationship("Payment", back_populates="ticket")


class Tariff(Base):
    __tablename__ = "tariffs"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    vehicle_type = Column(Enum(VehicleType), nullable=False)
    price_per_hour = Column(Numeric(10, 2), nullable=False)
    price_per_day = Column(Numeric(10, 2))
    price_per_month = Column(Numeric(10, 2))
    free_minutes = Column(Integer, default=15)
    max_daily_hours = Column(Integer, default=24)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=func.now())
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


class Subscription(Base):
    __tablename__ = "subscriptions"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    vehicle_id = Column(Integer, ForeignKey("vehicles.id"), nullable=False)
    tariff_id = Column(Integer, ForeignKey("tariffs.id"), nullable=False)
    start_date = Column(DateTime, nullable=False)
    end_date = Column(DateTime, nullable=False)
    is_active = Column(Boolean, default=True)
    auto_renew = Column(Boolean, default=False)
    created_at = Column(DateTime, default=func.now())
    
    user = relationship("User", back_populates="subscriptions")
    vehicle = relationship("Vehicle", back_populates="subscriptions")
    tariff = relationship("Tariff")


class Payment(Base):
    __tablename__ = "payments"
    
    id = Column(Integer, primary_key=True, index=True)
    ticket_id = Column(Integer, ForeignKey("tickets.id"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    amount = Column(Numeric(10, 2), nullable=False)
    method = Column(Enum(PaymentMethod), nullable=False)
    transaction_id = Column(String(100), unique=True, index=True)
    status = Column(String(20), default="pending")
    paid_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=func.now())
    
    ticket = relationship("Ticket", back_populates="payments")
    user = relationship("User", back_populates="payments")


class BarrierLog(Base):
    __tablename__ = "barrier_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    barrier_type = Column(String(20), nullable=False)
    action = Column(String(20), nullable=False)
    trigger_source = Column(String(50))
    plate = Column(String(20))
    success = Column(Boolean, default=True)
    error_message = Column(Text)
    created_at = Column(DateTime, default=func.now())


class SystemConfig(Base):
    __tablename__ = "system_config"
    
    id = Column(Integer, primary_key=True, index=True)
    key = Column(String(100), unique=True, nullable=False)
    value = Column(Text)
    description = Column(Text)
    updated_at = Column(DateTime, default=func.now(), onupdate=func.now())


Index('ix_tickets_vehicle_status', Ticket.vehicle_id, Ticket.status)
Index('ix_tickets_entry_time', Ticket.entry_time)
Index('ix_payments_ticket_status', Payment.ticket_id, Payment.status)