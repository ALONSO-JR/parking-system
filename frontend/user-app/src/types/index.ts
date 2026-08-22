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
  vehicle: Vehicle;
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
  tariff: Tariff;
  vehicle: Vehicle;
}

export interface Payment {
  id: number;
  ticket_id: number;
  user_id: number;
  amount: number;
  method: 'cash' | 'card' | 'mobile' | 'subscription' | 'free';
  status: string;
  paid_at: string | null;
}