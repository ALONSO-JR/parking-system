from pydantic import BaseModel, EmailStr, Field, ConfigDict
from datetime import datetime
from typing import Optional, List
from app.models import UserRole, VehicleType, TicketStatus, PaymentMethod


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[int] = None


class UserBase(BaseModel):
    email: EmailStr
    full_name: Optional[str] = None
    role: UserRole = UserRole.USER


class UserCreate(UserBase):
    password: str = Field(min_length=8)


class UserUpdate(BaseModel):
    full_name: Optional[str] = None
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class VehicleBase(BaseModel):
    plate: str = Field(pattern=r'^[A-Z0-9]{4,10}$')
    vehicle_type: VehicleType = VehicleType.CAR
    brand: Optional[str] = None
    model: Optional[str] = None
    color: Optional[str] = None
    rfid_tag: Optional[str] = None


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(BaseModel):
    vehicle_type: Optional[VehicleType] = None
    brand: Optional[str] = None
    model: Optional[str] = None
    color: Optional[str] = None
    rfid_tag: Optional[str] = None
    is_active: Optional[bool] = None


class VehicleResponse(VehicleBase):
    id: int
    owner_id: int
    is_active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class ParkingSpotBase(BaseModel):
    spot_number: str
    floor: int = 0
    zone: Optional[str] = None
    vehicle_type: VehicleType = VehicleType.CAR
    is_reserved: bool = False
    is_disabled: bool = False
    sensor_id: Optional[str] = None


class ParkingSpotCreate(ParkingSpotBase):
    pass


class ParkingSpotUpdate(BaseModel):
    floor: Optional[int] = None
    zone: Optional[str] = None
    vehicle_type: Optional[VehicleType] = None
    is_reserved: Optional[bool] = None
    is_disabled: Optional[bool] = None
    sensor_id: Optional[str] = None


class ParkingSpotResponse(ParkingSpotBase):
    id: int
    is_occupied: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class TicketBase(BaseModel):
    vehicle_id: int
    spot_id: Optional[int] = None
    entry_method: str = "manual"
    entry_plate_image: Optional[str] = None


class TicketCreate(TicketBase):
    pass


class TicketResponse(BaseModel):
    id: int
    ticket_number: str
    vehicle_id: int
    spot_id: Optional[int] = None
    entry_time: datetime
    exit_time: Optional[datetime] = None
    status: TicketStatus
    entry_method: str
    exit_method: Optional[str] = None
    entry_plate_image: Optional[str] = None
    exit_plate_image: Optional[str] = None
    vehicle: Optional[VehicleResponse] = None
    spot: Optional[ParkingSpotResponse] = None
    
    model_config = ConfigDict(from_attributes=True)


class TicketExit(BaseModel):
    exit_method: str = "manual"
    exit_plate_image: Optional[str] = None


class TariffBase(BaseModel):
    name: str
    vehicle_type: VehicleType
    price_per_hour: float
    price_per_day: Optional[float] = None
    price_per_month: Optional[float] = None
    free_minutes: int = 15
    max_daily_hours: int = 24


class TariffCreate(TariffBase):
    pass


class TariffUpdate(BaseModel):
    name: Optional[str] = None
    price_per_hour: Optional[float] = None
    price_per_day: Optional[float] = None
    price_per_month: Optional[float] = None
    free_minutes: Optional[int] = None
    max_daily_hours: Optional[int] = None
    is_active: Optional[bool] = None


class TariffResponse(TariffBase):
    id: int
    is_active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class SubscriptionBase(BaseModel):
    user_id: int
    vehicle_id: int
    tariff_id: int
    start_date: datetime
    end_date: datetime
    auto_renew: bool = False


class SubscriptionCreate(SubscriptionBase):
    pass


class SubscriptionResponse(SubscriptionBase):
    id: int
    is_active: bool
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class PaymentBase(BaseModel):
    ticket_id: int
    amount: float
    method: PaymentMethod
    transaction_id: Optional[str] = None


class PaymentCreate(PaymentBase):
    pass


class PaymentResponse(PaymentBase):
    id: int
    user_id: int
    status: str
    paid_at: Optional[datetime] = None
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class BarrierLogBase(BaseModel):
    barrier_type: str
    action: str
    trigger_source: Optional[str] = None
    plate: Optional[str] = None
    success: bool = True
    error_message: Optional[str] = None


class BarrierLogResponse(BarrierLogBase):
    id: int
    created_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class SystemConfigBase(BaseModel):
    key: str
    value: Optional[str] = None
    description: Optional[str] = None


class SystemConfigResponse(SystemConfigBase):
    id: int
    updated_at: datetime
    
    model_config = ConfigDict(from_attributes=True)


class DashboardStats(BaseModel):
    total_spots: int
    occupied_spots: int
    free_spots: int
    active_tickets: int
    today_revenue: float
    today_entries: int
    today_exits: int


class PlateRecognitionResult(BaseModel):
    plate: str
    confidence: float
    image_url: Optional[str] = None
    timestamp: datetime