import { supabase } from './client';
import { DriverLocation, Driver, Parcel, ActiveRoute } from './types';

export type RealtimeEvent = 
  | { type: 'DRIVER_LOCATION_UPDATE'; payload: DriverLocation }
  | { type: 'DRIVER_STATUS_CHANGE'; payload: Driver }
  | { type: 'PARCEL_STATUS_CHANGE'; payload: Parcel }
  | { type: 'ROUTE_UPDATE'; payload: ActiveRoute };

export class RealtimeService {
  private subscribers: Map<string, (event: RealtimeEvent) => void> = new Map();
  private channels: Map<string, any> = new Map();

  // Subscribe to driver location updates for a specific dispatcher
  subscribeToDriverLocations(dispatcherId: string, callback: (locations: DriverLocation[]) => void) {
    const channelName = `driver-locations-${dispatcherId}`;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'driver_locations',
          filter: `driver_id=in.(select id from drivers where dispatcher_id=eq.${dispatcherId})`
        },
        (payload) => {
          console.log('Driver location update:', payload);
          // Fetch updated locations for this dispatcher
          this.getDriverLocations(dispatcherId).then(callback);
        }
      )
      .subscribe();

    this.channels.set(channelName, channel);
    return channelName;
  }

  // Subscribe to driver status changes
  subscribeToDriverStatus(dispatcherId: string, callback: (drivers: Driver[]) => void) {
    const channelName = `driver-status-${dispatcherId}`;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'drivers',
          filter: `dispatcher_id=eq.${dispatcherId}`
        },
        (payload) => {
          console.log('Driver status update:', payload);
          // Fetch updated drivers for this dispatcher
          this.getDrivers(dispatcherId).then(callback);
        }
      )
      .subscribe();

    this.channels.set(channelName, channel);
    return channelName;
  }

  // Subscribe to parcel status changes
  subscribeToParcelUpdates(callback: (parcels: Parcel[]) => void) {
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
        (payload) => {
          console.log('Parcel update:', payload);
          // Fetch updated parcels
          this.getParcels().then(callback);
        }
      )
      .subscribe();

    this.channels.set(channelName, channel);
    return channelName;
  }

  // Subscribe to active route updates
  subscribeToRouteUpdates(dispatcherId: string, callback: (routes: ActiveRoute[]) => void) {
    const channelName = `route-updates-${dispatcherId}`;
    
    const channel = supabase
      .channel(channelName)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'active_routes',
          filter: `driver_id=in.(select id from drivers where dispatcher_id=eq.${dispatcherId})`
        },
        (payload) => {
          console.log('Route update:', payload);
          // Fetch updated routes for this dispatcher
          this.getActiveRoutes(dispatcherId).then(callback);
        }
      )
      .subscribe();

    this.channels.set(channelName, channel);
    return channelName;
  }

  // Unsubscribe from a channel
  unsubscribe(channelName: string) {
    const channel = this.channels.get(channelName);
    if (channel) {
      supabase.removeChannel(channel);
      this.channels.delete(channelName);
    }
  }

  // Unsubscribe from all channels
  unsubscribeAll() {
    for (const [channelName, channel] of this.channels) {
      supabase.removeChannel(channel);
    }
    this.channels.clear();
  }

  // Helper methods to fetch data
  private async getDriverLocations(dispatcherId: string): Promise<DriverLocation[]> {
    const { data, error } = await supabase
      .from('driver_locations')
      .select(`
        *,
        drivers!inner(dispatcher_id)
      `)
      .eq('drivers.dispatcher_id', dispatcherId)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching driver locations:', error);
      return [];
    }

    return data || [];
  }

  private async getDrivers(dispatcherId: string): Promise<Driver[]> {
    const { data, error } = await supabase
      .from('drivers')
      .select('*')
      .eq('dispatcher_id', dispatcherId);

    if (error) {
      console.error('Error fetching drivers:', error);
      return [];
    }

    return data || [];
  }

  private async getParcels(): Promise<Parcel[]> {
    const { data, error } = await supabase
      .from('parcels')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching parcels:', error);
      return [];
    }

    return data || [];
  }

  private async getActiveRoutes(dispatcherId: string): Promise<ActiveRoute[]> {
    const { data, error } = await supabase
      .from('active_routes')
      .select(`
        *,
        drivers!inner(dispatcher_id)
      `)
      .eq('drivers.dispatcher_id', dispatcherId);

    if (error) {
      console.error('Error fetching active routes:', error);
      return [];
    }

    return data || [];
  }
}

// Singleton instance
export const realtimeService = new RealtimeService();