import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, Clock, Truck, AlertCircle, RefreshCw } from 'lucide-react';
import { GoogleMap } from '../components/MapComponents/GoogleMap';
import { api } from '../services/api';

interface Vehicle {
  id: string;
  licensePlate: string;
  driverName: string;
  partnerName: string;
  status: string;
  trustScore: number;
  capacity: {
    weight: number;
    volume: number;
  };
  currentCapacity?: {
    weight: number;
    volume: number;
  };
  currentLocation: {
    lat: number;
    lng: number;
    address: string;
  };
  isInternal: boolean;
  blockchainId: string;
}

export function VehicleMap() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());

  useEffect(() => {
    loadVehicles();
    
    // Set up auto-refresh every 30 seconds
    const interval = setInterval(() => {
      loadVehicles();
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  const loadVehicles = async () => {
    try {
      setError(null);
      const response = await api.getVehicles();
      setVehicles(response.vehicles);
      setLastUpdated(new Date());
      setLoading(false);
    } catch (err) {
      setError('Failed to load vehicles: ' + (err as Error).message);
      setLoading(false);
    }
  };

  const handleVehicleClick = (vehicle: Vehicle) => {
    setSelectedVehicle(vehicle);
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-500';
      case 'busy': return 'bg-yellow-500';
      case 'offline': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusCount = (status: string) => {
    return vehicles.filter(v => v.status.toLowerCase() === status.toLowerCase()).length;
  };

  const filteredVehicles = vehicles.filter(vehicle => {
    if (filterStatus === 'all') return true;
    return vehicle.status.toLowerCase() === filterStatus.toLowerCase();
  });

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
          <p className="text-gray-600">Real-time vehicle locations and fleet status</p>
          <p className="text-xs text-gray-500 mt-1">
            Last updated: {lastUpdated.toLocaleTimeString()}
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Refresh button */}
          <button
            onClick={loadVehicles}
            disabled={loading}
            className="flex items-center space-x-2 px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          
          {/* Status filter */}
          <div className="flex items-center space-x-2">
            <label className="text-sm font-medium text-gray-700">Filter:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="border border-gray-300 rounded-md px-3 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Vehicles</option>
              <option value="active">Active</option>
              <option value="busy">Busy</option>
              <option value="offline">Offline</option>
            </select>
          </div>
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
                onClick={loadVehicles}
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
              <p className="text-sm font-medium text-gray-500">Total Vehicles</p>
              <p className="text-2xl font-bold text-gray-900">{vehicles.length}</p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-green-500 rounded-full"></div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Active</p>
              <p className="text-2xl font-bold text-green-600">
                {getStatusCount('active')}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">Internal Fleet</p>
              <p className="text-2xl font-bold text-blue-600">
                {vehicles.filter(v => v.isInternal).length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center">
              <div className="h-3 w-3 bg-purple-500 rounded-full"></div>
            </div>
            <div className="ml-3">
              <p className="text-sm font-medium text-gray-500">External Partners</p>
              <p className="text-2xl font-bold text-purple-600">
                {vehicles.filter(v => !v.isInternal).length}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Map */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-medium text-gray-900">Live Vehicle Tracking</h3>
          <div className="flex items-center space-x-4 text-sm text-gray-500">
            <div className="flex items-center space-x-2">
              <div className="h-3 w-3 bg-blue-500 rounded-full"></div>
              <span>Internal Fleet</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="h-3 w-3 bg-purple-500 rounded-full"></div>
              <span>External Partners</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="h-3 w-3 bg-red-500 rounded-full"></div>
              <span>Warehouse</span>
            </div>
          </div>
        </div>
        <GoogleMap
          drivers={filteredVehicles.map(vehicle => ({
            id: vehicle.id,
            dispatcher_id: 'default',
            name: vehicle.driverName,
            phone: 'N/A',
            vehicle_type: vehicle.isInternal ? 'MEDIUM' : 'LARGE',
            vehicle_license_plate: vehicle.licensePlate,
            capacity_weight: vehicle.capacity.weight,
            capacity_volume: vehicle.capacity.volume,
            status: vehicle.status.toLowerCase() as 'available' | 'busy' | 'offline',
            current_zone: vehicle.currentLocation.address,
            created_at: new Date().toISOString(),
            current_location: {
              id: `${vehicle.id}-location`,
              driver_id: vehicle.id,
              lat: vehicle.currentLocation.lat,
              lng: vehicle.currentLocation.lng,
              speed: 0,
              heading: 0,
              accuracy: 10,
              updated_at: new Date().toISOString()
            }
          }))}
          height="500px"
          onDriverClick={(driver) => {
            const vehicle = vehicles.find(v => v.id === driver.id);
            if (vehicle) handleVehicleClick(vehicle);
          }}
          warehouseLocation={{
            lat: 12.9716,
            lng: 77.5946,
            name: 'Thuranth Warehouse'
          }}
        />
      </div>

      {/* Vehicle details panel */}
      {selectedVehicle && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900">Vehicle Details</h3>
            <button
              onClick={() => setSelectedVehicle(null)}
              className="text-gray-400 hover:text-gray-600"
            >
              ✕
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Vehicle Information</h4>
              <div className="space-y-2 text-sm">
                <div><span className="font-medium">Driver:</span> {selectedVehicle.driverName}</div>
                <div><span className="font-medium">License Plate:</span> {selectedVehicle.licensePlate}</div>
                <div><span className="font-medium">Partner:</span> {selectedVehicle.partnerName}</div>
                <div><span className="font-medium">Fleet Type:</span> {selectedVehicle.isInternal ? 'Internal Fleet' : 'External Partner'}</div>
                <div><span className="font-medium">Trust Score:</span> {Math.round(selectedVehicle.trustScore * 100)}%</div>
                <div><span className="font-medium">Blockchain ID:</span> {selectedVehicle.blockchainId.substring(0, 16)}...</div>
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Status & Capacity</h4>
              <div className="space-y-2 text-sm">
                <div className="flex items-center space-x-2">
                  <span className="font-medium">Status:</span>
                  <div className={`w-3 h-3 rounded-full ${getStatusColor(selectedVehicle.status)}`}></div>
                  <span className="capitalize">{selectedVehicle.status}</span>
                </div>
                <div><span className="font-medium">Capacity:</span> {selectedVehicle.capacity.weight}kg / {selectedVehicle.capacity.volume}L</div>
                {selectedVehicle.currentCapacity && (
                  <div><span className="font-medium">Current Load:</span> {selectedVehicle.currentCapacity.weight}kg / {selectedVehicle.currentCapacity.volume}L</div>
                )}
                <div><span className="font-medium">Location:</span> {selectedVehicle.currentLocation.address}</div>
                <div><span className="font-medium">Coordinates:</span> {selectedVehicle.currentLocation.lat.toFixed(4)}, {selectedVehicle.currentLocation.lng.toFixed(4)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Vehicle list */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Fleet Overview</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {filteredVehicles.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Truck className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No vehicles found</h3>
              <p className="mt-1 text-sm text-gray-500">
                {filterStatus === 'all' 
                  ? 'No vehicles are currently registered.' 
                  : `No vehicles with status "${filterStatus}".`}
              </p>
            </div>
          ) : (
            filteredVehicles.map((vehicle) => (
              <div key={vehicle.id} className="px-6 py-4 hover:bg-gray-50 cursor-pointer" onClick={() => handleVehicleClick(vehicle)}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`w-3 h-3 rounded-full ${getStatusColor(vehicle.status)}`}></div>
                    <div>
                      <h4 className="text-sm font-medium text-gray-900">{vehicle.driverName}</h4>
                      <p className="text-sm text-gray-500">{vehicle.licensePlate} • {vehicle.partnerName}</p>
                    </div>
                    {!vehicle.isInternal && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                        External
                      </span>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 capitalize">{vehicle.status}</p>
                    <p className="text-sm text-gray-500">
                      Trust: {Math.round(vehicle.trustScore * 100)}% • {vehicle.capacity.weight}kg capacity
                    </p>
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