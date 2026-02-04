// Supabase Database Types for Thuranth Platform

export interface Database {
  public: {
    Tables: {
      dispatchers: {
        Row: {
          id: string;
          company_name: string;
          coverage_zones: any;
          api_key: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          company_name: string;
          coverage_zones?: any;
          api_key?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          company_name?: string;
          coverage_zones?: any;
          api_key?: string | null;
          created_at?: string;
        };
      };
      drivers: {
        Row: {
          id: string;
          dispatcher_id: string;
          name: string;
          phone: string | null;
          vehicle_type: 'SMALL' | 'MEDIUM' | 'LARGE';
          vehicle_license_plate: string | null;
          capacity_weight: number | null;
          capacity_volume: number | null;
          status: 'available' | 'busy' | 'offline';
          current_zone: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          dispatcher_id: string;
          name: string;
          phone?: string | null;
          vehicle_type: 'SMALL' | 'MEDIUM' | 'LARGE';
          vehicle_license_plate?: string | null;
          capacity_weight?: number | null;
          capacity_volume?: number | null;
          status?: 'available' | 'busy' | 'offline';
          current_zone?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          dispatcher_id?: string;
          name?: string;
          phone?: string | null;
          vehicle_type?: 'SMALL' | 'MEDIUM' | 'LARGE';
          vehicle_license_plate?: string | null;
          capacity_weight?: number | null;
          capacity_volume?: number | null;
          status?: 'available' | 'busy' | 'offline';
          current_zone?: string | null;
          created_at?: string;
        };
      };
      driver_locations: {
        Row: {
          id: string;
          driver_id: string;
          lat: number;
          lng: number;
          speed: number;
          heading: number;
          accuracy: number | null;
          updated_at: string;
        };
        Insert: {
          id?: string;
          driver_id: string;
          lat: number;
          lng: number;
          speed?: number;
          heading?: number;
          accuracy?: number | null;
          updated_at?: string;
        };
        Update: {
          id?: string;
          driver_id?: string;
          lat?: number;
          lng?: number;
          speed?: number;
          heading?: number;
          accuracy?: number | null;
          updated_at?: string;
        };
      };
      parcels: {
        Row: {
          id: string;
          warehouse_id: string | null;
          tracking_number: string;
          size_category: 'SMALL' | 'MEDIUM' | 'LARGE';
          weight: number | null;
          volume: number | null;
          delivery_zone: string;
          delivery_address: string | null;
          delivery_lat: number | null;
          delivery_lng: number | null;
          sla_deadline: string;
          status: 'arrived' | 'available' | 'assigned' | 'picked_up' | 'delivered';
          special_handling: any;
          created_at: string;
        };
        Insert: {
          id?: string;
          warehouse_id?: string | null;
          tracking_number: string;
          size_category: 'SMALL' | 'MEDIUM' | 'LARGE';
          weight?: number | null;
          volume?: number | null;
          delivery_zone: string;
          delivery_address?: string | null;
          delivery_lat?: number | null;
          delivery_lng?: number | null;
          sla_deadline: string;
          status?: 'arrived' | 'available' | 'assigned' | 'picked_up' | 'delivered';
          special_handling?: any;
          created_at?: string;
        };
        Update: {
          id?: string;
          warehouse_id?: string | null;
          tracking_number?: string;
          size_category?: 'SMALL' | 'MEDIUM' | 'LARGE';
          weight?: number | null;
          volume?: number | null;
          delivery_zone?: string;
          delivery_address?: string | null;
          delivery_lat?: number | null;
          delivery_lng?: number | null;
          sla_deadline?: string;
          status?: 'arrived' | 'available' | 'assigned' | 'picked_up' | 'delivered';
          special_handling?: any;
          created_at?: string;
        };
      };
      active_routes: {
        Row: {
          id: string;
          driver_id: string;
          parcel_id: string;
          pickup_location: any;
          delivery_location: any;
          waypoints: any;
          estimated_distance: number | null;
          estimated_duration: number | null;
          status: 'assigned' | 'en_route_pickup' | 'picked_up' | 'en_route_delivery' | 'delivered';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          driver_id: string;
          parcel_id: string;
          pickup_location?: any;
          delivery_location?: any;
          waypoints?: any;
          estimated_distance?: number | null;
          estimated_duration?: number | null;
          status?: 'assigned' | 'en_route_pickup' | 'picked_up' | 'en_route_delivery' | 'delivered';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          driver_id?: string;
          parcel_id?: string;
          pickup_location?: any;
          delivery_location?: any;
          waypoints?: any;
          estimated_distance?: number | null;
          estimated_duration?: number | null;
          status?: 'assigned' | 'en_route_pickup' | 'picked_up' | 'en_route_delivery' | 'delivered';
          created_at?: string;
          updated_at?: string;
        };
      };
      delivery_zones: {
        Row: {
          id: string;
          dispatcher_id: string;
          zone_name: string;
          boundary: any;
          center_lat: number | null;
          center_lng: number | null;
          radius_km: number | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          dispatcher_id: string;
          zone_name: string;
          boundary: any;
          center_lat?: number | null;
          center_lng?: number | null;
          radius_km?: number | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          dispatcher_id?: string;
          zone_name?: string;
          boundary?: any;
          center_lat?: number | null;
          center_lng?: number | null;
          radius_km?: number | null;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
  };
}

// Application Types
export interface DriverLocation {
  id: string;
  driver_id: string;
  lat: number;
  lng: number;
  speed: number;
  heading: number;
  accuracy?: number;
  updated_at: string;
}

export interface Driver {
  id: string;
  dispatcher_id: string;
  name: string;
  phone?: string;
  vehicle_type: 'SMALL' | 'MEDIUM' | 'LARGE';
  vehicle_license_plate?: string;
  capacity_weight?: number;
  capacity_volume?: number;
  status: 'available' | 'busy' | 'offline';
  current_zone?: string;
  created_at: string;
  current_location?: DriverLocation;
}

export interface Parcel {
  id: string;
  warehouse_id?: string;
  tracking_number: string;
  size_category: 'SMALL' | 'MEDIUM' | 'LARGE';
  weight?: number;
  volume?: number;
  delivery_zone: string;
  delivery_address?: string;
  delivery_lat?: number;
  delivery_lng?: number;
  sla_deadline: string;
  status: 'arrived' | 'available' | 'assigned' | 'picked_up' | 'delivered';
  special_handling: any;
  created_at: string;
}

export interface ActiveRoute {
  id: string;
  driver_id: string;
  parcel_id: string;
  pickup_location: {
    lat: number;
    lng: number;
    address: string;
  };
  delivery_location: {
    lat: number;
    lng: number;
    address: string;
  };
  waypoints: any[];
  estimated_distance?: number;
  estimated_duration?: number;
  status: 'assigned' | 'en_route_pickup' | 'picked_up' | 'en_route_delivery' | 'delivered';
  created_at: string;
  updated_at: string;
}

export interface LocationUpdate {
  driver_id: string;
  lat: number;
  lng: number;
  speed?: number;
  heading?: number;
  accuracy?: number;
  timestamp?: Date;
}

export interface CompatibilityResult {
  driver_id: string;
  distance_to_warehouse: number;
  eta_to_warehouse: number;
  capacity_match: boolean;
  sla_feasible: boolean;
  compatibility_score: number;
}