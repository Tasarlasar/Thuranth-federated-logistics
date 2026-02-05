import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Truck, 
  User, 
  MapPin, 
  Shield, 
  AlertCircle,
  Save,
  X,
  ExternalLink
} from 'lucide-react';
import { toast } from 'react-hot-toast';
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

interface VehicleFormData {
  licensePlate: string;
  driverName: string;
  partnerName: string;
  status: 'ACTIVE' | 'INACTIVE' | 'MAINTENANCE';
  isInternal: boolean;
  capacity: {
    weight: number;
    volume: number;
  };
  currentLocation: {
    lat: number;
    lng: number;
    address: string;
  };
  driverPhone?: string;
  vehicleType?: string;
}

export function FleetManagement() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState<VehicleFormData>({
    licensePlate: '',
    driverName: '',
    partnerName: '',
    status: 'ACTIVE',
    isInternal: true,
    capacity: { weight: 25, volume: 30 },
    currentLocation: { lat: 12.9716, lng: 77.5946, address: 'Bangalore, India' },
    driverPhone: '',
    vehicleType: 'Van'
  });

  useEffect(() => {
    loadVehicles();
  }, []);

  const loadVehicles = async () => {
    try {
      setError(null);
      const response = await api.getVehicles();
      setVehicles(response.vehicles);
      setLoading(false);
    } catch (err) {
      setError('Failed to load vehicles: ' + (err as Error).message);
      setLoading(false);
    }
  };

  const handleAddVehicle = async () => {
    try {
      // Since we don't have a real add API, we'll simulate it
      const newVehicle: Vehicle = {
        id: `vehicle-${Date.now()}`,
        licensePlate: formData.licensePlate,
        driverName: formData.driverName,
        partnerName: formData.partnerName || (formData.isInternal ? 'Thuranth Internal Fleet' : 'External Partner'),
        status: formData.status,
        trustScore: 0.85, // Default trust score
        capacity: formData.capacity,
        currentLocation: formData.currentLocation,
        isInternal: formData.isInternal,
        blockchainId: `blockchain-${Date.now()}`
      };

      // For now, just add to local state (in real app, this would call API)
      setVehicles([...vehicles, newVehicle]);
      toast.success('Vehicle added successfully!');
      setShowAddForm(false);
      resetForm();
    } catch (err) {
      toast.error('Failed to add vehicle: ' + (err as Error).message);
    }
  };

  const handleEditVehicle = async () => {
    if (!editingVehicle) return;

    try {
      // Update the vehicle in local state (in real app, this would call API)
      const updatedVehicles = vehicles.map(v => 
        v.id === editingVehicle.id 
          ? {
              ...v,
              licensePlate: formData.licensePlate,
              driverName: formData.driverName,
              partnerName: formData.partnerName,
              status: formData.status,
              capacity: formData.capacity,
              currentLocation: formData.currentLocation,
              isInternal: formData.isInternal
            }
          : v
      );
      
      setVehicles(updatedVehicles);
      toast.success('Vehicle updated successfully!');
      setEditingVehicle(null);
      resetForm();
    } catch (err) {
      toast.error('Failed to update vehicle: ' + (err as Error).message);
    }
  };

  const handleDeleteVehicle = async (vehicleId: string) => {
    if (!confirm('Are you sure you want to delete this vehicle?')) return;

    try {
      // Remove from local state (in real app, this would call API)
      setVehicles(vehicles.filter(v => v.id !== vehicleId));
      toast.success('Vehicle deleted successfully!');
    } catch (err) {
      toast.error('Failed to delete vehicle: ' + (err as Error).message);
    }
  };

  const resetForm = () => {
    setFormData({
      licensePlate: '',
      driverName: '',
      partnerName: '',
      status: 'ACTIVE',
      isInternal: true,
      capacity: { weight: 25, volume: 30 },
      currentLocation: { lat: 12.9716, lng: 77.5946, address: 'Bangalore, India' },
      driverPhone: '',
      vehicleType: 'Van'
    });
  };

  const startEdit = (vehicle: Vehicle) => {
    setEditingVehicle(vehicle);
    setFormData({
      licensePlate: vehicle.licensePlate,
      driverName: vehicle.driverName,
      partnerName: vehicle.partnerName,
      status: vehicle.status as any,
      isInternal: vehicle.isInternal,
      capacity: vehicle.capacity,
      currentLocation: vehicle.currentLocation
    });
  };

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-red-100 text-red-800';
      case 'maintenance': return 'bg-yellow-100 text-yellow-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-48 bg-gray-200 rounded"></div>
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
          <h1 className="text-2xl font-bold text-gray-900">🚛 Fleet Management</h1>
          <p className="text-gray-600">Manage your vehicle fleet and drivers</p>
        </div>
        
        <button
          onClick={() => setShowAddForm(true)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Vehicle
        </button>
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
                {vehicles.filter(v => v.status.toLowerCase() === 'active').length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200">
          <div className="flex items-center">
            <div className="h-8 w-8 bg-blue-100 rounded-full flex items-center justify-center">
              <Shield className="h-4 w-4 text-blue-600" />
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
              <ExternalLink className="h-4 w-4 text-purple-600" />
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

      {/* Vehicle grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {vehicles.map((vehicle) => (
          <div key={vehicle.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className={`p-2 rounded-full ${vehicle.isInternal ? 'bg-blue-100' : 'bg-purple-100'}`}>
                  <Truck className={`h-5 w-5 ${vehicle.isInternal ? 'text-blue-600' : 'text-purple-600'}`} />
                </div>
                <div>
                  <h3 className="text-lg font-medium text-gray-900">{vehicle.licensePlate}</h3>
                  <p className="text-sm text-gray-500">{vehicle.partnerName}</p>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => startEdit(vehicle)}
                  className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-full"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteVehicle(vehicle.id)}
                  className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-full"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <User className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">{vehicle.driverName}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-gray-400" />
                <span className="text-sm text-gray-600">{vehicle.currentLocation.address}</span>
              </div>
              
              <div className="flex items-center justify-between">
                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(vehicle.status)}`}>
                  {vehicle.status}
                </span>
                <span className="text-sm text-gray-500">
                  Trust: {Math.round(vehicle.trustScore * 100)}%
                </span>
              </div>
              
              <div className="text-sm text-gray-600">
                <p>Capacity: {vehicle.capacity.weight}kg / {vehicle.capacity.volume}L</p>
                {!vehicle.isInternal && (
                  <p className="text-xs text-purple-600 mt-1">External Partner - Privacy Protected</p>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Vehicle Modal */}
      {(showAddForm || editingVehicle) && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-full max-w-2xl shadow-lg rounded-md bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h3>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setEditingVehicle(null);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  License Plate *
                </label>
                <input
                  type="text"
                  value={formData.licensePlate}
                  onChange={(e) => setFormData({ ...formData, licensePlate: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="KA-01-001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Driver Name *
                </label>
                <input
                  type="text"
                  value={formData.driverName}
                  onChange={(e) => setFormData({ ...formData, driverName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="John Doe"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Partner Name
                </label>
                <input
                  type="text"
                  value={formData.partnerName}
                  onChange={(e) => setFormData({ ...formData, partnerName: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Partner Company Name"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="MAINTENANCE">Maintenance</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Weight Capacity (kg)
                </label>
                <input
                  type="number"
                  value={formData.capacity.weight}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    capacity: { ...formData.capacity, weight: Number(e.target.value) }
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Volume Capacity (L)
                </label>
                <input
                  type="number"
                  value={formData.capacity.volume}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    capacity: { ...formData.capacity, volume: Number(e.target.value) }
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Current Address
                </label>
                <input
                  type="text"
                  value={formData.currentLocation.address}
                  onChange={(e) => setFormData({ 
                    ...formData, 
                    currentLocation: { ...formData.currentLocation, address: e.target.value }
                  })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Bangalore, India"
                />
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={formData.isInternal}
                    onChange={(e) => setFormData({ ...formData, isInternal: e.target.checked })}
                    className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Internal Fleet Vehicle</span>
                </label>
                <p className="text-xs text-gray-500 mt-1">
                  Uncheck for external partner vehicles (will use privacy-protected IDs)
                </p>
              </div>
            </div>

            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setEditingVehicle(null);
                  resetForm();
                }}
                className="px-4 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={editingVehicle ? handleEditVehicle : handleAddVehicle}
                className="px-4 py-2 bg-blue-600 border border-transparent rounded-md text-sm font-medium text-white hover:bg-blue-700"
              >
                <Save className="h-4 w-4 mr-2 inline" />
                {editingVehicle ? 'Update Vehicle' : 'Add Vehicle'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}