-- RentC - Car & Bus Rental Booking System
-- PostgreSQL Schema (tanpa ORM)

CREATE TABLE IF NOT EXISTS admin_users (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role VARCHAR(30) NOT NULL DEFAULT 'OPERATOR' CHECK (role IN ('SUPER_ADMIN', 'OPERATOR')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS service_categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  vehicle_type VARCHAR(10) NOT NULL CHECK (vehicle_type IN ('CAR', 'BUS')),
  slug VARCHAR(120) NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS vehicles (
  id SERIAL PRIMARY KEY,
  category_id INT NOT NULL REFERENCES service_categories(id),
  name VARCHAR(150) NOT NULL,
  plate_number VARCHAR(30) NOT NULL UNIQUE,
  brand VARCHAR(80) NOT NULL,
  capacity INT NOT NULL,
  base_price NUMERIC(12, 2) NOT NULL,
  facilities JSONB NOT NULL DEFAULT '[]'::jsonb,
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  seat_layout_type VARCHAR(20),
  status VARCHAR(20) NOT NULL DEFAULT 'AVAILABLE' CHECK (status IN ('AVAILABLE', 'MAINTENANCE', 'INACTIVE')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicle_seats (
  id SERIAL PRIMARY KEY,
  vehicle_id INT NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  seat_number VARCHAR(10) NOT NULL,
  row_index INT NOT NULL,
  col_index INT NOT NULL,
  is_aisle BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (vehicle_id, seat_number)
);

CREATE TABLE IF NOT EXISTS routes (
  id SERIAL PRIMARY KEY,
  origin VARCHAR(120) NOT NULL,
  destination VARCHAR(120) NOT NULL,
  distance_km NUMERIC(8, 2),
  estimated_minutes INT,
  base_fare NUMERIC(12, 2) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS schedules (
  id SERIAL PRIMARY KEY,
  vehicle_id INT NOT NULL REFERENCES vehicles(id),
  route_id INT NOT NULL REFERENCES routes(id),
  departure_at TIMESTAMPTZ NOT NULL,
  arrival_at TIMESTAMPTZ NOT NULL,
  seat_price NUMERIC(12, 2) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'SCHEDULED' CHECK (status IN ('SCHEDULED', 'DEPARTED', 'COMPLETED', 'CANCELLED'))
);
CREATE INDEX IF NOT EXISTS idx_schedules_route_departure ON schedules (route_id, departure_at);

CREATE TABLE IF NOT EXISTS customers (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(150) NOT NULL,
  ktp_number VARCHAR(20) NOT NULL,
  whatsapp_number VARCHAR(25) NOT NULL,
  email VARCHAR(150),
  address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_customers_whatsapp ON customers (whatsapp_number);

CREATE TABLE IF NOT EXISTS bookings (
  id SERIAL PRIMARY KEY,
  booking_code VARCHAR(40) NOT NULL UNIQUE,
  customer_id INT NOT NULL REFERENCES customers(id),
  vehicle_id INT NOT NULL REFERENCES vehicles(id),
  schedule_id INT REFERENCES schedules(id),
  service_type VARCHAR(10) NOT NULL CHECK (service_type IN ('CAR', 'BUS')),
  start_at TIMESTAMPTZ NOT NULL,
  end_at TIMESTAMPTZ NOT NULL,
  pickup_location TEXT NOT NULL,
  dropoff_location TEXT NOT NULL,
  subtotal NUMERIC(12, 2) NOT NULL,
  discount_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL,
  booking_status VARCHAR(30) NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (
    booking_status IN (
      'PENDING_PAYMENT',
      'WAITING_VERIFICATION',
      'CONFIRMED',
      'ONGOING',
      'COMPLETED',
      'REJECTED',
      'CANCELLED',
      'EXPIRED'
    )
  ),
  customer_notes TEXT,
  admin_notes TEXT,
  ticket_token VARCHAR(80) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_bookings_vehicle_dates ON bookings (vehicle_id, start_at, end_at);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings (booking_status);

CREATE TABLE IF NOT EXISTS booking_seats (
  id SERIAL PRIMARY KEY,
  booking_id INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  schedule_id INT NOT NULL REFERENCES schedules(id),
  vehicle_seat_id INT NOT NULL REFERENCES vehicle_seats(id),
  passenger_name VARCHAR(150),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  lock_key VARCHAR(60) UNIQUE
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  booking_id INT NOT NULL UNIQUE REFERENCES bookings(id) ON DELETE CASCADE,
  method VARCHAR(30) NOT NULL DEFAULT 'BANK_TRANSFER' CHECK (method IN ('BANK_TRANSFER', 'EWALLET_MANUAL', 'GATEWAY_SANDBOX')),
  amount NUMERIC(12, 2) NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'UNPAID' CHECK (status IN ('UNPAID', 'WAITING_VERIFICATION', 'PAID', 'REJECTED', 'EXPIRED')),
  proof_image_url TEXT,
  gateway_order_id VARCHAR(120),
  gateway_ref VARCHAR(120),
  verified_by INT REFERENCES admin_users(id),
  paid_at TIMESTAMPTZ,
  verified_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS whatsapp_templates (
  id SERIAL PRIMARY KEY,
  code VARCHAR(60) NOT NULL UNIQUE,
  title VARCHAR(150) NOT NULL,
  body TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS whatsapp_logs (
  id SERIAL PRIMARY KEY,
  booking_id INT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
  recipient_phone VARCHAR(25) NOT NULL,
  template_code VARCHAR(60),
  message_body TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'SIMULATED' CHECK (status IN ('QUEUED', 'SENT', 'FAILED', 'SIMULATED')),
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
