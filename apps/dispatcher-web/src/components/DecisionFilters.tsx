import React from 'react';
import { X, Filter, Calendar, RotateCcw } from 'lucide-react';

interface DecisionFiltersProps {
  filters: {
    status: string;
    priority: string;
    search: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    dateRange?: {
      start: string;
      end: string;
    };
    confidenceRange?: {
      min: number;
      max: number;
    };
    vehicleType?: string;
  };
  onFiltersChange: (filters: any) => void;
  onClose: () => void;
}

export function DecisionFilters({ filters, onFiltersChange, onClose }: DecisionFiltersProps) {
  const handleFilterChange = (key: string, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  const clearFilters = () => {
    onFiltersChange({
      status: 'all',
      priority: 'all',
      search: '',
      sortBy: 'createdAt',
      sortOrder: 'desc',
      dateRange: { start: '', end: '' },
      confidenceRange: { min: 0, max: 100 },
      vehicleType: 'all',
    });
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-sm p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Filter className="h-5 w-5 text-gray-400" />
          <h3 className="text-lg font-medium text-gray-900">Filters</h3>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-500"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Status Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Status
          </label>
          <select
            value={filters.status}
            onChange={(e) => handleFilterChange('status', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVE">Approved</option>
            <option value="REJECT">Rejected</option>
          </select>
        </div>

        {/* Priority Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Priority
          </label>
          <select
            value={filters.priority}
            onChange={(e) => handleFilterChange('priority', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
            <option value="all">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        {/* Vehicle Type Filter */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Vehicle Type
          </label>
          <select
            value={filters.vehicleType || 'all'}
            onChange={(e) => handleFilterChange('vehicleType', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
            <option value="all">All Vehicle Types</option>
            <option value="2W">Two Wheeler</option>
            <option value="4W">Four Wheeler</option>
          </select>
        </div>

        {/* Sort By */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sort By
          </label>
          <select
            value={filters.sortBy || 'createdAt'}
            onChange={(e) => handleFilterChange('sortBy', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
            <option value="createdAt">Creation Time</option>
            <option value="confidenceScore">Confidence Score</option>
            <option value="parcelId">Parcel ID</option>
            <option value="vehicleId">Vehicle ID</option>
            <option value="priority">Priority</option>
          </select>
        </div>
      </div>

      {/* Advanced Filters Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        {/* Date Range */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            <Calendar className="inline h-4 w-4 mr-1" />
            Date Range
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={filters.dateRange?.start || ''}
              onChange={(e) => handleFilterChange('dateRange', { 
                ...filters.dateRange, 
                start: e.target.value 
              })}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
            <input
              type="date"
              value={filters.dateRange?.end || ''}
              onChange={(e) => handleFilterChange('dateRange', { 
                ...filters.dateRange, 
                end: e.target.value 
              })}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            />
          </div>
        </div>

        {/* Confidence Score Range */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Confidence Score Range
          </label>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="0"
              max="100"
              value={filters.confidenceRange?.min || 0}
              onChange={(e) => handleFilterChange('confidenceRange', { 
                ...filters.confidenceRange, 
                min: parseInt(e.target.value) 
              })}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="Min %"
            />
            <input
              type="number"
              min="0"
              max="100"
              value={filters.confidenceRange?.max || 100}
              onChange={(e) => handleFilterChange('confidenceRange', { 
                ...filters.confidenceRange, 
                max: parseInt(e.target.value) 
              })}
              className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              placeholder="Max %"
            />
          </div>
        </div>

        {/* Sort Order */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sort Order
          </label>
          <select
            value={filters.sortOrder || 'desc'}
            onChange={(e) => handleFilterChange('sortOrder', e.target.value)}
            className="block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
        <button
          onClick={clearFilters}
          className="inline-flex items-center text-sm text-gray-500 hover:text-gray-700"
        >
          <RotateCcw className="h-4 w-4 mr-1" />
          Clear all filters
        </button>
        <div className="text-sm text-gray-500">
          {Object.entries(filters).filter(([key, value]) => {
            if (key === 'dateRange') return (value as any)?.start || (value as any)?.end;
            if (key === 'confidenceRange') return (value as any)?.min !== 0 || (value as any)?.max !== 100;
            return value && value !== 'all' && value !== '';
          }).length} active filters
        </div>
      </div>
    </div>
  );
}