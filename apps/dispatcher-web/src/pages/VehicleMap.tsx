import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Clock, Truck, AlertCircle } from 'lucide-react';
import { GoogleMap } from '../components/MapComponents/GoogleMap';
import { supabaseService, Driver } from '../services/supabaseService';

export function VehicleMap() {
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [selectedDriver, setSelectedDriver] = useState<Driver | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');

  // Mock dispatcher ID - in real app, this would come from auth
  const dispatcherId = '550e8400-e29b-41d4-a716-446655440000';

  useEffect(() => {
    loadDrivers();
    
    // Set up real-time subscription
    const subscription = supabaseService.subscribeToDriverLocations(
      dispatcherId,
      (locations) => {
        console.log('Real-time location update:', locations);
        loadDrivers(); // Reload drivers with updated locations
      }
    );

    return () => {
      supabaseService.unsubscribe(subscription);
    };
  }, [dispatcherId]);

  const loadDrivers = async () => {
    try {
      setError(null);
      const driversData = await supabaseService.getDrivers(dispatcherId);
      setDrivers(driversData);
      setLoading(false);
    } catch (err) {
      setError('Failed to load drivers: ' + (err as Error).message);
      setLoading(false);
    }
  };

  const handleDriverClick = (driver: Driver) => {
    setSelectedDriver(driver);
  };

  const handleStatusChange = async (driverId: string, newStatus: 'available' | 'busy' | 'offline') => {
    try {
      await supabaseService.updateDriverStatus(driverId, newStatus);
      loadDrivers(); // Reload to get updated data
    } catch (err) {
      setError('Failed to update driver status: ' + (err as Error).message);
    }
  };

  const filteredDrivers = drivers.filter(driver => {
    if (filterStatus === 'all') return true;
    return driver.status === filterStatus;
  });

  const driversWithLocations = filteredDrivers.filter(driver => driver.current_location);

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
        <div className="h-96 bg-gray-200 rounded"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">🗺️ Vehicle Map</h1>
          <p className="text-gray-600">Real-time driver locations and fleet status</p>
        </div>
        
        {/* Status filter */}
        <div className="flex items-center space-x-2">
          <label className="text-sm font-medium text-gray-700">Filter:</label>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Drivers</option>
            <option value="available">Available</option>
            <option value="busy">Busy</option>
            <option value="offline">Offline</option>
          </select>
        </div>
      </div>

      {/* Error alert */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <p className="text-sm text-red-800">{error}</p>
              <button
                onClick={loadDrivers}
                className="mt-2 text-sm text-red-600 hover:text-red-500 underline"
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fleet statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <Truck className="h-8 w-8 text-blue-600" />
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Total Drivers</p>
              <p className="text-2xl font-bold text-gray-900">{drivers.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-green-500 rounded-full"></div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Available</p>
              <p className="text-2xl font-bold text-green-600">
                {drivers.filter(d => d.status === 'available').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-yellow-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-yellow-500 rounded-full"></div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Busy</p>
              <p className="text-2xl font-bold text-yellow-600">
                {drivers.filter(d => d.status === 'busy').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-red-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-red-500 rounded-full"></div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Offline</p>
              <p className="text-2xl font-bold text-red-600">
                {drivers.filter(d => d.status === 'offline').length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <GoogleMap
          drivers={driversWithLocations}
          height="500px"
          onDriverClick={handleDriverClick}
          warehouseLocation={{
            lat: 12.9716,
            lng: 77.5946,
            name: 'Thuranth Warehouse'
          }}
        />
      </div>

      {/* Driver details panel */}
      {selectedDriver && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Driver Details</h3>
            <button
              onClick={() => setSelectedDriver(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Driver Information</h4>
              <div className="space-y-2 text-sm">
                <div><span className="font-medium">Name:</span> {selectedDriver.name}</div>
                <div><span className="font-medium">Phone:</span> {selectedDriver.phone || 'N/A'}</div>
                <div><span className="font-medium">Vehicle Type:</span> {selectedDriver.vehicle_type}</div>
                <div><span className="font-medium">License Plate:</span> {selectedDriver.vehicle_license_plate || 'N/A'}</div>
                <div><span className="font-medium">Current Zone:</span> {selectedDriver.current_zone || 'N/A'}</div>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Status & Location</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <span className="font-medium">Status:</span>
                  <select
                    value={selectedDriver.status}
                    onChange={(e) => handleStatusChange(selectedDriver.id, e.target.value as any)}
                    className="border border-gray-300 rounded px-2 py-1 text-xs"
                  >
                    <option value="available">Available</option>
                    <option value="busy">Busy</option>
                    <option value="offline">Offline</option>
                  </select>
                </div>
                {selectedDriver.current_location && (
                  <>
                    <div><span className="font-medium">Location:</span> {selectedDriver.current_location.lat.toFixed(4)}, {selectedDriver.current_location.lng.toFixed(4)}</div>
                    <div><span className="font-medium">Speed:</span> {selectedDriver.current_location.speed || 0} km/h</div>
                    <div><span className="font-medium">Last Update:</span> {new Date(selectedDriver.current_location.updated_at).toLocaleString()}</div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Driver list */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Fleet Overview</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {filteredDrivers.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Truck className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No drivers found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {filterStatus === 'all' 
                  ? 'No drivers are currently registered.' 
                  : `No drivers with status "${filterStatus}".`}
              </p>
            </div>
          ) : (
            filteredDrivers.map((driver) => (
              <div key={driver.id} className="px-6 py-4 hover:bg-gray-50 cursor-pointer" onClick={() => handleDriverClick(driver)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${
                      driver.status === 'available' ? 'bg-green-500' :
                      driver.status === 'busy' ? 'bg-yellow-500' : 'bg-red-500'
                    }`}></div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">{driver.name}</h4>
                      <p className="text-sm text-gray-500">{driver.vehicle_type} • {driver.vehicle_license_plate || 'No plate'}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 capitalize">{driver.status}</p>
                    {driver.current_location && (
                      <p className="text-sm text-gray-500">
                        {driver.current_location.speed || 0} km/h • {new Date(driver.current_location.updated_at).toLocaleTimeString()}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}