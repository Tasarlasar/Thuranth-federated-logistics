import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import {
  CheckCircle,
  XCircle,
  Clock,
  AlertTriangle,
  Filter,
  Search,
  X,
} from 'lucide-react';
import { DecisionCard } from '../components/DecisionCard';
import { DecisionFilters } from '../components/DecisionFilters';
import { DecisionModal } from '../components/DecisionModal';
import { SavedSearches } from '../components/SavedSearches';
import { api } from '../services/api';
import { notificationService } from '../services/notifications';
import { ConsolidationDecision, DecisionType } from '@thuranth/shared-types';

export function DecisionCenter() {
  const [selectedDecision, setSelectedDecision] = useState<ConsolidationDecision | null>(null);
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    search: '',
    sortBy: 'createdAt',
    sortOrder: 'desc' as 'asc' | 'desc',
    dateRange: { start: '', end: '' },
    confidenceRange: { min: 0, max: 100 },
    vehicleType: 'all',
  });
  const [showFilters, setShowFilters] = useState(false);

  const queryClient = useQueryClient();

  const { data: decisions, isLoading } = useQuery({
    queryKey: ['decisions', filters],
    queryFn: () => api.getDecisions(filters),
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
  });

  const approveMutation = useMutation({
    mutationFn: (decisionId: string) => api.approveDecision(decisionId),
    onSuccess: async (_, decisionId) => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      toast.success('Decision approved successfully');
      
      // Find the decision to get driver and parcel info
      const decision = decisions?.find(d => d.id === decisionId);
      if (decision && decision.vehicleId) {
        // Notify driver about the approved consolidation
        const notificationResult = await notificationService.notifyConsolidationApproved(
          decision.vehicleId, // Assuming vehicleId maps to driverId
          decision.parcelId,
          decision.vehicleId,
          { minutes: 15, kilometers: 2.5 } // This should come from the decision data
        );
        
        if (!notificationResult.success) {
          toast.error('Decision approved but driver notification failed');
        }
      }
      
      setSelectedDecision(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to approve decision');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ decisionId, reason }: { decisionId: string; reason: string }) =>
      api.rejectDecision(decisionId, reason),
    onSuccess: async (_, { decisionId, reason }) => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      toast.success('Decision rejected');
      
      // Find the decision to get driver info
      const decision = decisions?.find(d => d.id === decisionId);
      if (decision && decision.vehicleId) {
        // Notify driver about the rejection
        await notificationService.notifyConsolidationRejected(
          decision.vehicleId, // Assuming vehicleId maps to driverId
          decision.parcelId,
          reason
        );
      }
      
      setSelectedDecision(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to reject decision');
    },
  });

  const overrideMutation = useMutation({
    mutationFn: ({ decisionId, reason }: { decisionId: string; reason: string }) =>
      api.overrideDecision(decisionId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      toast.success('Decision overridden');
      setSelectedDecision(null);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to override decision');
    },
  });

  const handleApprove = (decisionId: string) => {
    approveMutation.mutate(decisionId);
  };

  const handleReject = (decisionId: string, reason: string) => {
    rejectMutation.mutate({ decisionId, reason });
  };

  const handleOverride = (decisionId: string, reason: string) => {
    overrideMutation.mutate({ decisionId, reason });
  };

  const getStatusIcon = (status: DecisionType) => {
    switch (status) {
      case 'APPROVE':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'REJECT':
        return <XCircle className="h-5 w-5 text-red-500" />;
      case 'PENDING':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      default:
        return <AlertTriangle className="h-5 w-5 text-gray-500" />;
    }
  };

  const getStatusColor = (status: DecisionType) => {
    switch (status) {
      case 'APPROVE':
        return 'bg-green-100 text-green-800';
      case 'REJECT':
        return 'bg-red-100 text-red-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const filteredDecisions = decisions?.filter((decision) => {
    // Status filter
    if (filters.status !== 'all' && decision.decision !== filters.status) {
      return false;
    }
    
    // Search filter (parcel ID, vehicle ID, request ID)
    if (filters.search) {
      const searchLower = filters.search.toLowerCase();
      const matchesParcel = decision.parcelId.toLowerCase().includes(searchLower);
      const matchesVehicle = decision.vehicleId?.toLowerCase().includes(searchLower);
      const matchesRequest = decision.requestId?.toLowerCase().includes(searchLower);
      if (!matchesParcel && !matchesVehicle && !matchesRequest) {
        return false;
      }
    }
    
    // Date range filter
    if (filters.dateRange?.start || filters.dateRange?.end) {
      const decisionDate = new Date(decision.createdAt);
      if (filters.dateRange.start && decisionDate < new Date(filters.dateRange.start)) {
        return false;
      }
      if (filters.dateRange.end && decisionDate > new Date(filters.dateRange.end)) {
        return false;
      }
    }
    
    // Confidence range filter
    if (filters.confidenceRange) {
      const confidencePercent = decision.confidenceScore * 100;
      if (confidencePercent < filters.confidenceRange.min || confidencePercent > filters.confidenceRange.max) {
        return false;
      }
    }
    
    return true;
  })?.sort((a, b) => {
    // Sorting logic
    const { sortBy, sortOrder } = filters;
    let aValue: any, bValue: any;
    
    switch (sortBy) {
      case 'confidenceScore':
        aValue = a.confidenceScore;
        bValue = b.confidenceScore;
        break;
      case 'parcelId':
        aValue = a.parcelId;
        bValue = b.parcelId;
        break;
      case 'vehicleId':
        aValue = a.vehicleId || '';
        bValue = b.vehicleId || '';
        break;
      case 'createdAt':
      default:
        aValue = new Date(a.createdAt);
        bValue = new Date(b.createdAt);
        break;
    }
    
    if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1;
    if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1;
    return 0;
  }) || [];

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="bg-white shadow rounded-lg p-6">
            <div className="h-4 bg-gray-200 rounded w-1/4 mb-2"></div>
            <div className="h-6 bg-gray-200 rounded w-1/2 mb-4"></div>
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Decision Center</h1>
          <p className="mt-1 text-sm text-gray-500">
            Review and approve consolidation decisions
          </p>
        </div>
        <div className="flex items-center space-x-3">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <Filter className="h-4 w-4 mr-2" />
            Filters
          </button>
        </div>
      </div>

      {/* Filters and Saved Searches */}
      {showFilters && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <DecisionFilters
              filters={filters}
              onFiltersChange={setFilters}
              onClose={() => setShowFilters(false)}
            />
          </div>
          <div>
            <SavedSearches
              currentFilters={filters}
              onLoadSearch={setFilters}
            />
          </div>
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-gray-400" />
        </div>
        <input
          type="text"
          placeholder="Search by parcel ID, vehicle ID, or request ID..."
          value={filters.search}
          onChange={(e) => setFilters({ ...filters, search: e.target.value })}
          className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:placeholder-gray-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
        />
        {filters.search && (
          <button
            onClick={() => setFilters({ ...filters, search: '' })}
            className="absolute inset-y-0 right-0 pr-3 flex items-center"
          >
            <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
          </button>
        )}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-4">
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Clock className="h-8 w-8 text-yellow-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Pending
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredDecisions.filter(d => d.decision === 'PENDING').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <CheckCircle className="h-8 w-8 text-green-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Approved
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredDecisions.filter(d => d.decision === 'APPROVE').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <XCircle className="h-8 w-8 text-red-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Rejected
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredDecisions.filter(d => d.decision === 'REJECT').length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-5">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-8 w-8 text-blue-400" />
              </div>
              <div className="ml-5 w-0 flex-1">
                <dl>
                  <dt className="text-sm font-medium text-gray-500 truncate">
                    Total
                  </dt>
                  <dd className="text-lg font-medium text-gray-900">
                    {filteredDecisions.length}
                  </dd>
                </dl>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Decisions list */}
      <div className="space-y-4">
        {filteredDecisions.length === 0 ? (
          <div className="text-center py-12">
            <AlertTriangle className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No decisions found</h3>
            <p className="mt-1 text-sm text-gray-500">
              Try adjusting your filters or search criteria.
            </p>
          </div>
        ) : (
          filteredDecisions.map((decision) => (
            <DecisionCard
              key={decision.id}
              decision={decision}
              onView={() => setSelectedDecision(decision)}
              onApprove={() => handleApprove(decision.id)}
              onReject={(reason) => handleReject(decision.id, reason)}
              isLoading={
                approveMutation.isLoading ||
                rejectMutation.isLoading ||
                overrideMutation.isLoading
              }
            />
          ))
        )}
      </div>

      {/* Decision Modal */}
      {selectedDecision && (
        <DecisionModal
          decision={selectedDecision}
          onClose={() => setSelectedDecision(null)}
          onApprove={() => handleApprove(selectedDecision.id)}
          onReject={(reason) => handleReject(selectedDecision.id, reason)}
          onOverride={(reason) => handleOverride(selectedDecision.id, reason)}
          isLoading={
            approveMutation.isLoading ||
            rejectMutation.isLoading ||
            overrideMutation.isLoading
          }
        />
      )}
    </div>
  );
}