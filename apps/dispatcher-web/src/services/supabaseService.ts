import { createClient } from '@supabase/supabase-js';

// Supabase configuration
const SUPABASE_URL = 'https://rrhyprstuvudbwwxzfxx.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJyaHlwcnN0dXZ1ZGJ3d3h6Znh4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAyMTUxOTksImV4cCI6MjA4NTc5MTE5OX0.U3o9XTXT1U3ALfKClj33sQh8EgocFLVbYBFEAPb61iQ';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  realtime: {
    params: {
      eventsPerSecond: 10
    }
  }
});

// Types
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

export interface CompatibleDriver {
  driver_id: string;
  driver_name: string;
  vehicle_type: string;
  distance_km: number;
  distance_score: number;
  capacity_score: number;
  trust_score: number;
  zone_familiarity_score: number;
  sla_feasibility_score: number;
  total_score: number;
  score_breakdown: {
    distance_score: number;
    capacity_score: number;
    trust_score: number;
    zone_familiarity_score: number;
    sla_feasibility_score: number;
  };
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

export type SupabaseParcel = Parcel;

// Service class for Supabase operations
export class SupabaseService {
  private static instance: SupabaseService;
  private subscriptions: Map<string, any> = new Map();

  static getInstance(): SupabaseService {
    if (!SupabaseService.instance) {
      SupabaseService.instance = new SupabaseService();
    }
    return SupabaseService.instance;
  }

  // Driver operations
  async getDrivers(dispatcherId?: string): Promise<Driver[]> {
    let query = supabase
      .from('drivers')
      .select(`
        *,
        driver_locations (
          lat,
          lng,
          speed,
          heading,
          accuracy,
          updated_at
        )
      `);

    if (dispatcherId) {
      query = query.eq('dispatcher_id', dispatcherId);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching drivers:', error);
      return [];
    }

    return (data || []).map(driver => ({
      ...driver,
      current_location: driver.driver_locations?.[0] || null
    }));
  }

  async updateDriverStatus(driverId: string, status: 'available' | 'busy' | 'offline'): Promise<boolean> {
    const { error } = await supabase
      .from('drivers')
      .update({ status })
      .eq('id', driverId);

    if (error) {
      console.error('Error updating driver status:', error);
      return false;
    }

    return true;
  }

  // Location operations
  async getDriverLocations(dispatcherId?: string): Promise<DriverLocation[]> {
    let query = supabase
      .from('driver_locations')
      .select(`
        *,
        drivers!inner (
          dispatcher_id,
          name,
          vehicle_type,
          status
        )
      `);

    if (dispatcherId) {
      query = query.eq('drivers.dispatcher_id', dispatcherId);
    }

    const { data, error } = await query
      .order('updated_at', { ascending: false })
      .limit(100);

    if (error) {
      console.error('Error fetching driver locations:', error);
      return [];
    }

    return data || [];
  }

  async updateDriverLocation(driverId: string, location: {
    lat: number;
    lng: number;
    speed?: number;
    heading?: number;
    accuracy?: number;
  }): Promise<boolean> {
    const { error } = await supabase
      .from('driver_locations')
      .upsert({
        driver_id: driverId,
        lat: location.lat,
        lng: location.lng,
        speed: location.speed || 0,
        heading: location.heading || 0,
        accuracy: location.accuracy || 10,
        updated_at: new Date().toISOString()
      });

    if (error) {
      console.error('Error updating driver location:', error);
      return false;
    }

    return true;
  }

  // Parcel operations
  async getParcels(status?: string): Promise<SupabaseParcel[]> {
    let query = supabase
      .from('parcels')
      .select('*');

    if (status) {
      query = query.eq('status', status);
    }

    const { data, error } = await query.order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching parcels:', error);
      return [];
    }

    return data || [];
  }

  async createParcel(parcel: Omit<SupabaseParcel, 'id' | 'created_at'>): Promise<SupabaseParcel | null> {
    const { data, error } = await supabase
      .from('parcels')
      .insert([parcel])
      .select()
      .single();

    if (error) {
      console.error('Error creating parcel:', error);
      return null;
    }

    return data;
  }

  async updateParcelStatus(parcelId: string, status: SupabaseParcel['status']): Promise<boolean> {
    const { error } = await supabase
      .from('parcels')
      .update({ status })
      .eq('id', parcelId);

    if (error) {
      console.error('Error updating parcel status:', error);
      return false;
    }

    return true;
  }

  // Enhanced driver selection with multi-factor scoring
  async getCompatibleDriversWithScores(parcel: {
    size_category: string;
    weight?: number;
    delivery_zone: string;
    sla_deadline: string;
    warehouse_lat?: number;
    warehouse_lng?: number;
  }): Promise<CompatibleDriver[]> {
    const { data, error } = await supabase
      .rpc('get_compatible_drivers_with_scores', {
        parcel_size: parcel.size_category,
        parcel_weight: parcel.weight || 0,
        delivery_zone: parcel.delivery_zone,
        warehouse_lat: parcel.warehouse_lat || 12.9716,
        warehouse_lng: parcel.warehouse_lng || 77.5946,
        sla_deadline: parcel.sla_deadline,
        max_distance_km: 15
      });

    if (error) {
      console.error('Error getting compatible drivers with scores:', error);
      return [];
    }

    return data || [];
  }

  // Legacy method for backward compatibility
  async getCompatibleDrivers(parcel: {
    size_category: string;
    weight?: number;
    warehouse_lat: number;
    warehouse_lng: number;
  }): Promise<any[]> {
    const compatibleDrivers = await this.getCompatibleDriversWithScores({
      size_category: parcel.size_category,
      weight: parcel.weight,
      delivery_zone: 'Unknown',
      sla_deadline: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
      warehouse_lat: parcel.warehouse_lat,
      warehouse_lng: parcel.warehouse_lng
    });

    return compatibleDrivers.map(driver => ({
      driver_id: driver.driver_id,
      driver_name: driver.driver_name,
      vehicle_type: driver.vehicle_type,
      distance_km: driver.distance_km,
      total_score: driver.total_score
    }));
  }

  // Update driver performance after delivery
  async updateDriverPerformance(driverId: string, deliveryData: {
    was_on_time: boolean;
    customer_rating?: number;
    delivery_zone: string;
    distance_km: number;
    delivery_duration_minutes: number;
  }): Promise<boolean> {
    try {
      // Insert delivery history
      const { error: historyError } = await supabase
        .from('delivery_history')
        .insert({
          driver_id: driverId,
          was_on_time: deliveryData.was_on_time,
          delivery_zone: deliveryData.delivery_zone,
          customer_rating: deliveryData.customer_rating || null,
          distance_km: deliveryData.distance_km,
          delivery_duration_minutes: deliveryData.delivery_duration_minutes,
          delivery_time: new Date().toISOString()
        });

      if (historyError) {
        console.error('Error inserting delivery history:', historyError);
        return false;
      }

      // Update zone familiarity
      const { error: zoneError } = await supabase
        .rpc('update_driver_zone_familiarity', {
          p_driver_id: driverId,
          p_zone_name: deliveryData.delivery_zone,
          p_was_successful: deliveryData.was_on_time,
          p_delivery_time: deliveryData.delivery_duration_minutes
        });

      if (zoneError) {
        console.error('Error updating zone familiarity:', zoneError);
      }

      // Recalculate driver performance metrics
      await this.recalculateDriverPerformance(driverId);

      return true;
    } catch (error) {
      console.error('Error updating driver performance:', error);
      return false;
    }
  }

  // Recalculate driver performance metrics
  private async recalculateDriverPerformance(driverId: string): Promise<void> {
    const { data: history, error } = await supabase
      .from('delivery_history')
      .select('*')
      .eq('driver_id', driverId)
      .order('delivery_time', { ascending: false })
      .limit(100); // Consider last 100 deliveries

    if (error || !history) {
      console.error('Error fetching delivery history:', error);
      return;
    }

    const totalDeliveries = history.length;
    const successfulDeliveries = history.filter(d => d.was_on_time).length;
    const onTimeDeliveries = history.filter(d => d.was_on_time).length;
    const ratingsHistory = history.filter(d => d.customer_rating).map(d => d.customer_rating);
    const averageRating = ratingsHistory.length > 0 
      ? ratingsHistory.reduce((sum, rating) => sum + rating, 0) / ratingsHistory.length 
      : 0;

    // Calculate trust score (weighted average of recent performance)
    const recentHistory = history.slice(0, 20); // Last 20 deliveries
    const recentOnTimeRate = recentHistory.length > 0 
      ? recentHistory.filter(d => d.was_on_time).length / recentHistory.length 
      : 0.75;
    
    const trustScore = Math.min(1.0, Math.max(0.0, 
      (recentOnTimeRate * 0.6) + 
      (Math.min(averageRating / 5, 1) * 0.3) + 
      (Math.min(successfulDeliveries / Math.max(totalDeliveries, 1), 1) * 0.1)
    ));

    // Update performance record
    const { error: updateError } = await supabase
      .from('driver_performance')
      .upsert({
        driver_id: driverId,
        total_deliveries: totalDeliveries,
        successful_deliveries: successfulDeliveries,
        on_time_deliveries: onTimeDeliveries,
        average_rating: Math.round(averageRating * 100) / 100,
        trust_score: Math.round(trustScore * 100) / 100,
        last_calculated: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

    if (updateError) {
      console.error('Error updating driver performance:', updateError);
    }
  }

  // Real-time subscriptions
  subscribeToDriverLocations(dispatcherId: string, callback: (locations: DriverLocation[]) => void): string {
    const channelName = `driver-locations-${dispatcherId}`;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'driver_locations'
        },
        async (payload) => {
          console.log('Driver location update:', payload);
          // Fetch updated locations
          const locations = await this.getDriverLocations(dispatcherId);
          callback(locations);
        }
      )
      .subscribe();

    this.subscriptions.set(channelName, channel);
    return channelName;
  }

  subscribeToDriverStatus(dispatcherId: string, callback: (drivers: Driver[]) => void): string {
    const channelName = `driver-status-${dispatcherId}`;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'drivers'
        },
        async (payload) => {
          console.log('Driver status update:', payload);
          // Fetch updated drivers
          const drivers = await this.getDrivers(dispatcherId);
          callback(drivers);
        }
      )
      .subscribe();

    this.subscriptions.set(channelName, channel);
    return channelName;
  }

  subscribeToParcelUpdates(callback: (parcels: SupabaseParcel[]) => void): string {
    const channelName = 'parcel-updates';
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'parcels'
        },
        async (payload) => {
          console.log('Parcel update:', payload);
          // Fetch updated parcels
          const parcels = await this.getParcels();
          callback(parcels);
        }
      )
      .subscribe();

    this.subscriptions.set(channelName, channel);
    return channelName;
  }

  unsubscribe(channelName: string): void {
    const channel = this.subscriptions.get(channelName);
    if (channel) {
      supabase.removeChannel(channel);
      this.subscriptions.delete(channelName);
    }
  }

  unsubscribeAll(): void {
    for (const [channelName, channel] of this.subscriptions) {
      supabase.removeChannel(channel);
    }
    this.subscriptions.clear();
  }

  // Test connection
  async testConnection(): Promise<boolean> {
    try {
      const { data, error } = await supabase.from('dispatchers').select('count').limit(1);
      return !error;
    } catch (error) {
      console.error('Supabase connection test failed:', error);
      return false;
    }
  }
}

// Export singleton instance
export const supabaseService = SupabaseService.getInstance();