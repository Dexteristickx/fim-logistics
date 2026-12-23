-- ==============================================================================
-- FIM Logistics (Ibadan) — Production Supabase PostgreSQL + PostGIS Schema
-- Includes strict Row-Level Security (RLS), immutable order event audit trail,
-- and 30-day GPS breadcrumb retention purge for NDPA compliance.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Roles & User Profiles
CREATE TYPE user_role AS ENUM ('admin', 'dispatcher', 'rider', 'customer');
CREATE TYPE rider_availability AS ENUM ('offline', 'available', 'on_trip');
CREATE TYPE order_status AS ENUM (
  'pending',
  'assigned',
  'en_route_pickup',
  'picked_up',
  'in_transit',
  'delivered',
  'cancelled'
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  role user_role NOT NULL DEFAULT 'customer',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Riders
CREATE TABLE IF NOT EXISTS public.riders (
  profile_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  vehicle_type TEXT NOT NULL DEFAULT 'bike',
  plate_number TEXT NOT NULL,
  status rider_availability NOT NULL DEFAULT 'offline',
  last_location GEOGRAPHY(POINT, 4326),
  last_heading DOUBLE PRECISION,
  last_seen_at TIMESTAMPTZ
);

-- 3. Ibadan Delivery Zones
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  base_fee_ngn INTEGER NOT NULL CHECK (base_fee_ngn >= 500),
  center GEOGRAPHY(POINT, 4326) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. Orders
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_code TEXT NOT NULL UNIQUE,
  service_type TEXT NOT NULL CHECK (service_type IN ('pickup', 'delivery', 'dropoff')),
  pickup_zone_id TEXT NOT NULL REFERENCES public.delivery_zones(id),
  pickup_address TEXT NOT NULL,
  pickup_landmark TEXT NOT NULL,
  pickup_coords GEOGRAPHY(POINT, 4326) NOT NULL,
  dropoff_zone_id TEXT NOT NULL REFERENCES public.delivery_zones(id),
  dropoff_address TEXT NOT NULL,
  dropoff_landmark TEXT NOT NULL,
  dropoff_coords GEOGRAPHY(POINT, 4326) NOT NULL,
  sender_name TEXT NOT NULL,
  sender_phone TEXT NOT NULL,
  recipient_name TEXT NOT NULL,
  recipient_phone TEXT NOT NULL,
  package_description TEXT NOT NULL,
  package_size TEXT NOT NULL CHECK (package_size IN ('small', 'medium', 'large')),
  quoted_fee_ngn INTEGER NOT NULL CHECK (quoted_fee_ngn > 0),
  payment_method TEXT NOT NULL DEFAULT 'pay_on_pickup' CHECK (payment_method IN ('pay_on_pickup', 'pay_on_delivery', 'online_transfer')),
  payment_status TEXT NOT NULL DEFAULT 'unpaid' CHECK (payment_status IN ('unpaid', 'paid', 'refunded')),
  rider_id UUID REFERENCES public.riders(profile_id),
  status order_status NOT NULL DEFAULT 'pending',
  delivery_pin_hash TEXT NOT NULL,
  pod_photo_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_orders_tracking_code ON public.orders(tracking_code);
CREATE INDEX IF NOT EXISTS idx_orders_rider_status ON public.orders(rider_id, status);

-- 5. Immutable Order Events Audit Log
CREATE TABLE IF NOT EXISTS public.order_events (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  status order_status NOT NULL,
  actor_id UUID REFERENCES public.profiles(id),
  actor_role TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Throttled Live GPS Location Pings (30-day retention)
CREATE TABLE IF NOT EXISTS public.order_location_pings (
  id BIGSERIAL PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  rider_id UUID NOT NULL REFERENCES public.riders(profile_id),
  coords GEOGRAPHY(POINT, 4326) NOT NULL,
  heading DOUBLE PRECISION,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pings_order_time ON public.order_location_pings(order_id, recorded_at DESC);

-- ==============================================================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_location_pings ENABLE ROW LEVEL SECURITY;

-- Helper: check if current user is admin/dispatcher
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN LANGUAGE SQL SECURITY DEFINER STABLE AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'dispatcher') AND is_active = TRUE
  );
$$;

-- Delivery zones are readable by anyone
CREATE POLICY "Zones readable by all" ON public.delivery_zones FOR SELECT USING (is_active = TRUE);
CREATE POLICY "Staff manage zones" ON public.delivery_zones FOR ALL USING (public.is_staff());

-- Profiles: users read own profile; staff read all
CREATE POLICY "Read own profile" ON public.profiles FOR SELECT USING (id = auth.uid() OR public.is_staff());
CREATE POLICY "Staff manage profiles" ON public.profiles FOR ALL USING (public.is_staff());

-- Riders: riders read/update own row; staff manage all
CREATE POLICY "Rider own record" ON public.riders FOR SELECT USING (profile_id = auth.uid() OR public.is_staff());
CREATE POLICY "Rider update own availability" ON public.riders FOR UPDATE USING (profile_id = auth.uid());
CREATE POLICY "Staff manage riders" ON public.riders FOR ALL USING (public.is_staff());

-- Orders: NO anonymous direct SELECT! Public tracking MUST go through sanitized API/RPC.
CREATE POLICY "Staff full order access" ON public.orders FOR ALL USING (public.is_staff());
CREATE POLICY "Rider read assigned active orders" ON public.orders FOR SELECT
  USING (rider_id = auth.uid() AND status NOT IN ('cancelled'));
CREATE POLICY "Rider update assigned active orders" ON public.orders FOR UPDATE
  USING (rider_id = auth.uid() AND status IN ('assigned', 'en_route_pickup', 'picked_up', 'in_transit'));

-- Order events: immutable insert for staff/assigned rider
CREATE POLICY "Staff read all events" ON public.order_events FOR SELECT USING (public.is_staff());
CREATE POLICY "Rider read own order events" ON public.order_events FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.rider_id = auth.uid()));
CREATE POLICY "Staff or assigned rider insert events" ON public.order_events FOR INSERT
  WITH CHECK (
    public.is_staff() OR EXISTS (
      SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.rider_id = auth.uid()
    )
  );

-- Location pings: only assigned rider during active trip can insert
CREATE POLICY "Rider insert active trip pings" ON public.order_location_pings FOR INSERT
  WITH CHECK (
    rider_id = auth.uid() AND EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_id AND o.rider_id = auth.uid()
        AND o.status IN ('en_route_pickup', 'picked_up', 'in_transit')
    )
  );
CREATE POLICY "Staff read pings" ON public.order_location_pings FOR SELECT USING (public.is_staff());

-- ==============================================================================
-- NDPA COMPLIANCE: Auto-purge GPS breadcrumbs older than 30 days
-- Schedule via pg_cron: SELECT cron.schedule('purge-old-gps', '0 3 * * *', 'SELECT public.purge_old_gps_pings();');
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.purge_old_gps_pings()
RETURNS VOID LANGUAGE SQL SECURITY DEFINER AS $$
  DELETE FROM public.order_location_pings WHERE recorded_at < NOW() - INTERVAL '30 days';
$$;
