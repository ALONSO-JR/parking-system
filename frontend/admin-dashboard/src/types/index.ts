export interface User {
  id: number;
  email: string;
  full_name: string | null;
  role: 'admin' | 'operator' | 'user';
  is_active: boolean;
  created_at: string;
}

export interface Vehicle {
  id: number;
  plate: string;
  vehicle_type: 'car' | 'motorcycle' | 'truck' | 'bus' | 'other';
  brand: string | null;
  model: string | null;
  color: string | null;
  owner_id: number;
  rfid_tag: string | null;
  is_active: boolean;
  created_at: string;
}

export interface ParkingSpot {
  id: number;
  spot_number: string;
  floor: number;
  zone: string | null;
  vehicle_type: 'car' | 'motorcycle' | 'truck' | 'bus' | 'other';
  is_occupied: boolean;
  is_reserved: boolean;
  is_disabled: boolean;
  sensor_id: string | null;
  created_at: string;
}

export interface Ticket {
  id: number;
  ticket_number: string;
  vehicle_id: number;
  spot_id: number | null;
  entry_time: string;
  exit_time: string | null;
  status: 'active' | 'paid' | 'exited' | 'cancelled' | 'lost';
  entry_method: string;
  exit_method: string | null;
  entry_plate_image: string | null;
  exit_plate_image: string | null;
  vehicle: Vehicle;
  spot: ParkingSpot | null;
}

export interface Tariff {
  id: number;
  name: string;
  vehicle_type: 'car' | 'motorcycle' | 'truck' | 'bus' | 'other';
  price_per_hour: number;
  price_per_day: number | null;
  price_per_month: number | null;
  free_minutes: number;
  max_daily_hours: number;
  is_active: boolean;
  created_at: string;
}

export interface Subscription {
  id: number;
  user_id: number;
  vehicle_id: number;
  tariff_id: number;
  start_date: string;
  end_date: string;
  is_active: boolean;
  auto_renew: boolean;
  created_at: string;
  tariff: Tariff;
  vehicle: Vehicle;
}

export interface Payment {
  id: number;
  ticket_id: number;
  user_id: number;
  amount: number;
  method: 'cash' | 'card' | 'mobile' | 'subscription' | 'free';
  transaction_id: string | null;
  status: string;
  paid_at: string | null;
  created_at: string;
}

export interface DashboardStats {
  total_spots: number;
  occupied_spots: number;
  free_spots: number;
  active_tickets: number;
  today_revenue: number;
  today_entries: number;
  today_exits: number;
}

export interface HardwareStatus {
  barriers: Record<string, { is_open: boolean }>;
  rfid_readers: string[];
  printers: string[];
  anpr_available: boolean;
  initialized: boolean;
  mock_mode: boolean;
}

export interface PlateResult {
  plate: string;
  confidence: number;
  region: string | null;
  image_url: string | null;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}