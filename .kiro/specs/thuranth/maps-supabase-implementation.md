# Google Maps + Supabase Integration Implementation Plan

## Overview
This document outlines the complete implementation plan for integrating Google Maps API and Supabase into the Thuranth platform based on the provided TRD specifications.

## 1. Supabase Database Schema Implementation

### Tables to Create

```sql
-- Dispatchers table
CREATE TABLE dispatchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name TEXT NOT NULL,
    coverage_zones JSONB,
    api_key TEXT UNIQUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Drivers table
CREATE TABLE drivers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatcher_id UUID REFERENCES dispatchers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    phone TEXT,
    vehicle_type TEXT NOT NULL CHECK (vehicle_type IN ('2W', '4W')),
    vehicle_license_plate TEXT,
    capacity_weight INTEGER, -- in kg
    capacity_volume INTEGER, -- in liters
    status TEXT DEFAULT 'offline' CHECK (status IN ('available', 'busy', 'offline')),
    current_zone TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Real-time driver locations
CREATE TABLE driver_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    speed DOUBLE PRECISION DEFAULT 0,
    heading DOUBLE PRECISION DEFAULT 0,
    accuracy DOUBLE PRECISION,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enhanced parcels table for warehouse integration
CREATE TABLE parcels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID,
    tracking_number TEXT UNIQUE NOT NULL,
    size_category TEXT NOT NULL CHECK (size_category IN ('SMALL', 'MEDIUM', 'LARGE')),
    weight DOUBLE PRECISION,
    volume DOUBLE PRECISION,
    delivery_zone TEXT NOT NULL,
    delivery_address TEXT,
    delivery_lat DOUBLE PRECISION,
    delivery_lng DOUBLE PRECISION,
    sla_deadline TIMESTAMP WITH TIME ZONE NOT NULL,
    status TEXT DEFAULT 'arrived' CHECK (status IN ('arrived', 'available', 'assigned', 'picked_up', 'delivered')),
    special_handling JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Active routes for real-time tracking
CREATE TABLE active_routes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID REFERENCES drivers(id) ON DELETE CASCADE,
    parcel_id UUID REFERENCES parcels(id) ON DELETE CASCADE,
    pickup_location JSONB, -- {lat, lng, address}
    delivery_location JSONB, -- {lat, lng, address}
    waypoints JSONB DEFAULT '[]',
    estimated_distance DOUBLE PRECISION,
    estimated_duration INTEGER, -- in minutes
    status TEXT DEFAULT 'assigned' CHECK (status IN ('assigned', 'en_route_pickup', 'picked_up', 'en_route_delivery', 'delivered')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Geofencing zones
CREATE TABLE delivery_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispatcher_id UUID REFERENCES dispatchers(id) ON DELETE CASCADE,
    zone_name TEXT NOT NULL,
    boundary JSONB NOT NULL, -- GeoJSON polygon
    center_lat DOUBLE PRECISION,
    center_lng DOUBLE PRECISION,
    radius_km DOUBLE PRECISION,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Row Level Security (RLS) Policies

```sql
-- Enable RLS on all tables
ALTER TABLE dispatchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE drivers ENABLE ROW LEVEL SECURITY;
ALTER TABLE driver_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE parcels ENABLE ROW LEVEL SECURITY;
ALTER TABLE active_routes ENABLE ROW LEVEL SECURITY;
ALTER TABLE delivery_zones ENABLE ROW LEVEL SECURITY;

-- Dispatcher isolation policies
CREATE POLICY "Dispatchers can only see their own data" ON drivers
    FOR ALL USING (dispatcher_id = auth.uid()::uuid);

CREATE POLICY "Drivers can only see their own locations" ON driver_locations
    FOR ALL USING (driver_id IN (SELECT id FROM drivers WHERE dispatcher_id = auth.uid()::uuid));
```

## 2. Google Maps Integration Points

### Web Dashboard Components

#### 2.1 Enhanced VehicleMap Component (`/map`)
**Location**: `apps/dispatcher-web/src/pages/VehicleMap.tsx`

**Features to Implement**:
- Real-time driver markers with status indicators
- Route visualization for active deliveries
- Click driver marker → show details panel
- Geofencing zones overlay
- Distance/ETA calculations
- Auto-refresh every 10-15 seconds

**Google Maps APIs Used**:
- Maps JavaScript API (map display)
- Directions API (route visualization)

#### 2.2 Warehouse Map Component (`/warehouse`)
**Location**: `apps/dispatcher-web/src/pages/Warehouse.tsx`

**Features to Add**:
- Map centered on warehouse location
- Show compatible drivers as ghost markers (no names)
- Distance circles from warehouse
- ETA calculations for pickup
- Visual compatibility indicators

**Google Maps APIs Used**:
- Maps JavaScript API (map display)
- Distance Matrix API (ETA calculations)

#### 2.3 Dashboard Mini Map Widget (`/dashboard`)
**Location**: `apps/dispatcher-web/src/pages/Dashboard.tsx`

**Features to Add**:
- Small map widget showing fleet overview
- Zone-based driver distribution
- Active deliveries count by area
- Click to expand to full map

### Mobile Application Components

#### 2.4 Navigation Screen
**Location**: `apps/driver-mobile/src/screens/NavigationAssistantScreen.tsx`

**Features to Implement**:
- Optional in-app map preview
- "Open in Google Maps" deep-link
- Current location + destination markers
- Route suggestions (no enforcement)
- Privacy-compliant location sharing

**Google Maps APIs Used**:
- Maps JavaScript API (React Native)
- Directions API (route suggestions)

#### 2.5 Home Screen Location Awareness
**Location**: `apps/driver-mobile/src/screens/HomeScreen.tsx`

**Features to Add**:
- Show current zone coverage
- Distance to warehouse
- Nearby pickup opportunities indicator
- Location permission management

## 3. Real-Time Location Updates Architecture

### 3.1 Mobile App Location Service
**File**: `apps/driver-mobile/src/services/locationService.ts`

```typescript
interface LocationUpdate {
  driverId: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  accuracy: number;
  timestamp: Date;
}

class LocationService {
  // Update frequency: 10-15 sec active, 30-60 sec idle
  // Offline capability with sync when online
  // Battery optimization
}
```

### 3.2 Supabase Real-Time Subscriptions
**File**: `apps/dispatcher-web/src/services/supabaseService.ts`

```typescript
// Subscribe to driver location changes
supabase
  .channel('driver-locations')
  .on('postgres_changes', {
    event: '*',
    schema: 'public',
    table: 'driver_locations'
  }, (payload) => {
    // Update map markers in real-time
  })
  .subscribe();
```

### 3.3 WebSocket Integration
**Enhancement**: `apps/dispatcher-web/src/providers/WebSocketProvider.tsx`

- Bridge Supabase subscriptions to existing WebSocket system
- Maintain backward compatibility
- Add location update events

## 4. Driver Compatibility & Assignment Logic

### 4.1 Enhanced Compatibility Service
**File**: `services/decision-engine/src/services/compatibilityService.ts`

**Factors to Evaluate**:
- Dispatcher ID isolation (privacy)
- Vehicle type compatibility
- Current capacity vs parcel requirements
- Distance to warehouse (< 15km threshold)
- SLA feasibility calculations
- Current driver status (available/busy)

### 4.2 Distance & ETA Calculations
**Integration**: Google Distance Matrix API

```typescript
interface CompatibilityCheck {
  driverId: string;
  distanceToWarehouse: number; // km
  etaToWarehouse: number; // minutes
  capacityMatch: boolean;
  slaFeasible: boolean;
  compatibilityScore: number;
}
```

## 5. Privacy & Data Minimization Implementation

### 5.1 Location Data Retention
- Store only last 24 hours of location data
- Automatic cleanup of old location records
- Coarse location accuracy for privacy

### 5.2 Driver Visibility Controls
- Dispatchers see only their own fleet
- No cross-dispatcher driver visibility
- Ghost markers for warehouse compatibility (no driver names)

### 5.3 Data Collection Transparency
**Mobile App Privacy Notice**:
```
"We collect only minimal location data required for delivery confirmation 
and operational safety. Navigation routes are never monitored or evaluated."
```

## 6. API Key Management Strategy

### 6.1 Environment Configuration
**Development Keys** (HTTP referrer restricted):
```env
# .env files
VITE_GOOGLE_MAPS_API_KEY=your_dev_key_here
VITE_GOOGLE_MAPS_LIBRARIES=places,geometry
```

**Server/Mobile Keys** (IP/Bundle restricted):
```env
GOOGLE_MAPS_SERVER_API_KEY=your_server_key_here
```

### 6.2 Key Usage Separation
- **Web Dashboard**: Development key (referrer restricted)
- **Mobile App**: Server key (bundle ID restricted)
- **Backend Services**: Server key (IP restricted)

## 7. Implementation Phases

### Phase 1: Supabase Setup
1. Create Supabase project
2. Implement database schema
3. Set up RLS policies
4. Create service integration layer

### Phase 2: Web Dashboard Maps
1. Enhance VehicleMap component
2. Add warehouse map functionality
3. Implement real-time location updates
4. Add dashboard mini-map widget

### Phase 3: Mobile App Integration
1. Add location services
2. Implement navigation assistance
3. Add privacy controls
4. Test offline capabilities

### Phase 4: Real-Time System
1. Supabase subscriptions
2. WebSocket bridge
3. Location update optimization
4. Performance testing

### Phase 5: Driver Assignment Logic
1. Enhanced compatibility service
2. Distance/ETA calculations
3. Privacy-compliant notifications
4. SLA feasibility checks

## 8. Testing Strategy

### 8.1 Location Accuracy Testing
- Test with different GPS accuracy levels
- Verify privacy compliance
- Battery usage optimization

### 8.2 Real-Time Performance
- 100-500 concurrent drivers simulation
- WebSocket connection stability
- Database performance under load

### 8.3 Privacy Compliance
- Verify dispatcher isolation
- Test data retention policies
- Validate minimal data collection

## 9. Files That Will Be Modified/Created

### New Files to Create:
- `packages/supabase-client/src/index.ts`
- `packages/supabase-client/src/types.ts`
- `packages/supabase-client/src/realtime.ts`
- `apps/driver-mobile/src/services/locationService.ts`
- `apps/driver-mobile/src/services/mapsService.ts`
- `apps/dispatcher-web/src/services/supabaseService.ts`
- `apps/dispatcher-web/src/components/MapComponents/`
- `services/location-service/` (new microservice)

### Files to Enhance:
- `apps/dispatcher-web/src/pages/VehicleMap.tsx`
- `apps/dispatcher-web/src/pages/Warehouse.tsx`
- `apps/dispatcher-web/src/pages/Dashboard.tsx`
- `apps/driver-mobile/src/screens/NavigationAssistantScreen.tsx`
- `apps/driver-mobile/src/screens/HomeScreen.tsx`
- `services/decision-engine/src/services/compatibilityService.ts`
- `apps/dispatcher-web/src/providers/WebSocketProvider.tsx`

## 10. Ready for Implementation

This plan is comprehensive and ready for implementation once you provide:
1. Google Maps API keys (development + server)
2. Supabase project credentials
3. Confirmation to proceed with the implementation

The architecture maintains strict TRD compliance with:
- ✅ Dispatcher fleet isolation
- ✅ Privacy-first location handling
- ✅ 10-15 second location updates
- ✅ Offline capability
- ✅ Geofencing alerts
- ✅ SLA-compliant assignment logic
- ✅ Minimal data collection
- ✅ Driver autonomy preservation