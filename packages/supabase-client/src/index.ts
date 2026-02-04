// Main exports for Supabase client package
export { supabase, supabaseAdmin, testConnection } from './client';
export { realtimeService, RealtimeService } from './realtime';
export type { 
  Database, 
  DriverLocation, 
  Driver, 
  Parcel, 
  ActiveRoute, 
  LocationUpdate, 
  CompatibilityResult,
  RealtimeEvent
} from './types';