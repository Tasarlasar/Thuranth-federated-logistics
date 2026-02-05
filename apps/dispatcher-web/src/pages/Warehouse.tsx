import React, { useState, useEffect } from 'react';
import { Package, Plus, Clock, CheckCircle, AlertCircle, Shield } from 'lucide-react';
import { BlockchainVerification } from '../components/BlockchainVerification';

interface WarehouseParcel {
  id: string;
  trackingNumber: string;
  status: string;
  sizeCategory: string;
  weight?: number;
  deliveryZone: string;
  slaDeadline: string;
  specialHandling: {
    fragile: boolean;
    cod: boolean;
    signatureRequired: boolean;
  };
  createdAt: string;
  madeAvailableAt?: string;
  assignedDriver?: string;
}

interface ParcelForm {
  sizeCategory: string;
  weight: string;
  deliveryZone: string;
  slaDeadline: string;
  specialHandling: {
    fragile: boolean;
    cod: boolean;
    signatureRequired: boolean;
  };
}

export function Warehouse() {
  const [parcels, setParcels] = useState<WarehouseParcel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [selectedParcel, setSelectedParcel] = useState<WarehouseParcel | null>(null);

  const [form, setForm] = useState<ParcelForm>({
    sizeCategory: 'MEDIUM',
    weight: '',
    deliveryZone: '',
    slaDeadline: '',
    specialHandling: {
      fragile: false,
      cod: false,
      signatureRequired: false
    }
  });

  useEffect(() => {
    fetchParcels();
    const interval = setInterval(fetchParcels, 5000); // Refresh every 5 seconds for real-time updates
    return () => clearInterval(interval);
  }, []);

  const fetchParcels = async () => {
    try {
      const response = await fetch('/api/warehouse/parcels');
      const data = await response.json();
      setParcels(data.parcels || []);
      setLoading(false);
    } catch (err) {
      setError('Failed to fetch parcels: ' + (err as Error).message);
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/warehouse/parcels', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(`Parcel ${data.parcel.trackingNumber} registered successfully!`);
        setForm({
          sizeCategory: 'MEDIUM',
          weight: '',
          deliveryZone: '',
          slaDeadline: '',
          specialHandling: {
            fragile: false,
            cod: false,
            signatureRequired: false
          }
        });
        setShowForm(false);
        fetchParcels();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to register parcel');
      }
    } catch (err) {
      setError('Failed to register parcel: ' + (err as Error).message);
    }
  };

  const handleMakeAvailable = async (parcelId: string) => {
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch(`/api/warehouse/parcels/${parcelId}/make-available`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      if (response.ok) {
        const data = await response.json();
        setSuccess(`Parcel made available! ${data.compatibleDriversNotified} drivers notified.`);
        fetchParcels();
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to make parcel available');
      }
    } catch (err) {
      setError('Failed to make parcel available: ' + (err as Error).message);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ARRIVED_AT_WAREHOUSE':
        return 'bg-yellow-100 text-yellow-800';
      case 'AVAILABLE_FOR_LAST_MILE':
        return 'bg-blue-100 text-blue-800';
      case 'ASSIGNED_FOR_PICKUP':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'ARRIVED_AT_WAREHOUSE':
        return <Package className="h-4 w-4" />;
      case 'AVAILABLE_FOR_LAST_MILE':
        return <Clock className="h-4 w-4" />;
      case 'ASSIGNED_FOR_PICKUP':
        return <CheckCircle className="h-4 w-4" />;
      default:
        return <AlertCircle className="h-4 w-4" />;
    }
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
        <div className="space-y-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-24 bg-gray-200 rounded"></div>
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
          <h1 className="text-2xl font-bold text-gray-900">📦 Warehouse Intake</h1>
          <p className="text-gray-600">Manual parcel registration and last-mile dispatch</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Plus className="h-4 w-4 mr-2" />
          Register New Parcel
        </button>
      </div>

      {/* Alerts */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <AlertCircle className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          </div>
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <CheckCircle className="h-5 w-5 text-green-400" />
            <div className="ml-3">
              <p className="text-sm text-green-800">{success}</p>
            </div>
          </div>
        </div>
      )}

      {/* Registration Form */}
      {showForm && (
        <div className="bg-white shadow rounded-lg p-6">
          <h2 className="text-lg font-medium text-gray-900 mb-4">Register New Parcel</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Size Category *
                </label>
                <select
                  value={form.sizeCategory}
                  onChange={(e) => setForm({ ...form, sizeCategory: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  required
                >
                  <option value="SMALL">Small (up to 5kg, 5L)</option>
                  <option value="MEDIUM">Medium (up to 15kg, 15L)</option>
                  <option value="LARGE">Large (up to 35kg, 35L)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={form.weight}
                  onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="Optional"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  Delivery Zone *
                </label>
                <input
                  type="text"
                  value={form.deliveryZone}
                  onChange={(e) => setForm({ ...form, deliveryZone: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  placeholder="e.g., Koramangala, Whitefield"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700">
                  SLA Deadline *
                </label>
                <input
                  type="datetime-local"
                  value={form.slaDeadline}
                  onChange={(e) => setForm({ ...form, slaDeadline: e.target.value })}
                  className="mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Special Handling
              </label>
              <div className="space-y-2">
                <label className="inline-flex items-center">
                  <input
                    type="checkbox"
                    checked={form.specialHandling.fragile}
                    onChange={(e) => setForm({
                      ...form,
                      specialHandling: { ...form.specialHandling, fragile: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Fragile</span>
                </label>
                <label className="inline-flex items-center ml-6">
                  <input
                    type="checkbox"
                    checked={form.specialHandling.cod}
                    onChange={(e) => setForm({
                      ...form,
                      specialHandling: { ...form.specialHandling, cod: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Cash on Delivery</span>
                </label>
                <label className="inline-flex items-center ml-6">
                  <input
                    type="checkbox"
                    checked={form.specialHandling.signatureRequired}
                    onChange={(e) => setForm({
                      ...form,
                      specialHandling: { ...form.specialHandling, signatureRequired: e.target.checked }
                    })}
                    className="rounded border-gray-300 text-blue-600 shadow-sm focus:border-blue-300 focus:ring focus:ring-blue-200 focus:ring-opacity-50"
                  />
                  <span className="ml-2 text-sm text-gray-700">Signature Required</span>
                </label>
              </div>
            </div>

            <div className="flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                Register Parcel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Parcels List */}
      <div className="bg-white shadow rounded-lg">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-medium text-gray-900">Warehouse Parcels</h2>
        </div>
        <div className="divide-y divide-gray-200">
          {parcels.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Package className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">No parcels registered</h3>
              <p className="mt-1 text-sm text-gray-500">
                Get started by registering your first parcel.
              </p>
            </div>
          ) : (
            parcels.map((parcel) => (
              <div key={parcel.id} className="px-6 py-4 flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3">
                    <div className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(parcel.status)}`}>
                      {getStatusIcon(parcel.status)}
                      <span className="ml-1">{parcel.status.replace(/_/g, ' ')}</span>
                    </div>
                    <h3 className="text-sm font-medium text-gray-900">{parcel.trackingNumber}</h3>
                  </div>
                  <div className="mt-1 text-sm text-gray-500">
                    <span className="font-medium">Size:</span> {parcel.sizeCategory} |{' '}
                    <span className="font-medium">Zone:</span> {parcel.deliveryZone} |{' '}
                    <span className="font-medium">SLA:</span> {new Date(parcel.slaDeadline).toLocaleString()}
                  </div>
                  {parcel.weight && (
                    <div className="mt-1 text-sm text-gray-500">
                      <span className="font-medium">Weight:</span> {parcel.weight}kg
                    </div>
                  )}
                  {Object.values(parcel.specialHandling).some(v => v) && (
                    <div className="mt-1 text-sm text-gray-500">
                      <span className="font-medium">Special:</span>{' '}
                      {Object.entries(parcel.specialHandling)
                        .filter(([, v]) => v)
                        .map(([k]) => k)
                        .join(', ')}
                    </div>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  {parcel.status === 'ARRIVED_AT_WAREHOUSE' && (
                    <button
                      onClick={() => handleMakeAvailable(parcel.id)}
                      className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500"
                    >
                      Make Available for Pickup
                    </button>
                  )}
                  <button
                    onClick={() => setSelectedParcel(parcel)}
                    className="inline-flex items-center px-3 py-2 border border-gray-300 text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                  >
                    <Shield className="h-4 w-4 mr-1" />
                    Blockchain
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Blockchain Verification Modal */}
      {selectedParcel && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Blockchain Verification - {selectedParcel.trackingNumber}
              </h3>
              <button
                onClick={() => setSelectedParcel(null)}
                className="text-gray-400 hover:text-gray-600"
              >
                <span className="sr-only">Close</span>
                <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <BlockchainVerification trackingId={selectedParcel.trackingNumber} />
          </div>
        </div>
      )}
    </div>
  );
}