import React, { useState } from 'react';
import { ConsolidationDecision } from '@thuranth/shared-types';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  MapPin, 
  Truck, 
  Package,
  AlertTriangle,
  Eye,
  Lock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { usePermissions } from '../hooks/usePermissions';

interface DecisionCardProps {
  decision: ConsolidationDecision;
  onView: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
  isLoading: boolean;
}

export function DecisionCard({ decision, onView, onApprove, onReject, isLoading }: DecisionCardProps) {
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const { canApproveDecisions, canRejectDecisions } = usePermissions();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVE':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      case 'REJECT':
        return <XCircle className="h-5 w-5 text-red-500" />;
      default:
        return <Clock className="h-5 w-5 text-yellow-500" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'APPROVE':
        return 'bg-green-100 text-green-800';
      case 'REJECT':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-yellow-100 text-yellow-800';
    }
  };

  const getRiskLevel = (confidenceScore: number) => {
    if (confidenceScore >= 0.8) return { level: 'Low', color: 'text-green-600' };
    if (confidenceScore >= 0.6) return { level: 'Medium', color: 'text-yellow-600' };
    return { level: 'High', color: 'text-red-600' };
  };

  const risk = getRiskLevel(decision.confidenceScore);

  const handleReject = () => {
    if (rejectReason.trim() && rejectReason.length >= 10) {
      onReject(rejectReason);
      setShowRejectModal(false);
      setRejectReason('');
    }
  };

  return (
    <>
      <div className="bg-white shadow rounded-lg border border-gray-200 hover:shadow-md transition-shadow">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center space-x-3">
              <div className="flex-shrink-0">
                {getStatusIcon(decision.decision)}
              </div>
              <div>
                <h3 className="text-lg font-medium text-gray-900">
                  Parcel {decision.parcelId}
                </h3>
                <p className="text-sm text-gray-500">
                  Created {formatDistanceToNow(new Date(decision.createdAt), { addSuffix: true })}
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(decision.decision)}`}>
                {decision.decision}
              </span>
              <span className={`text-sm font-medium ${risk.color}`}>
                {risk.level} Risk
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="flex items-center space-x-2">
              <Package className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Parcel ID</p>
                <p className="text-sm font-medium text-gray-900">{decision.parcelId}</p>
              </div>
            </div>
            {decision.vehicleId && (
              <div className="flex items-center space-x-2">
                <Truck className="h-4 w-4 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Vehicle</p>
                  <p className="text-sm font-medium text-gray-900">{decision.vehicleId}</p>
                </div>
              </div>
            )}
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-4 w-4 text-gray-400" />
              <div>
                <p className="text-xs text-gray-500">Confidence</p>
                <p className="text-sm font-medium text-gray-900">
                  {Math.round(decision.confidenceScore * 100)}%
                </p>
              </div>
            </div>
          </div>

          {decision.constraintAnalysis && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-gray-900 mb-2">Constraint Analysis</h4>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                {Object.entries(decision.constraintAnalysis).map(([key, result]) => (
                  <div key={key} className="flex items-center space-x-1">
                    <div className={`w-2 h-2 rounded-full ${(result as any).passed ? 'bg-green-500' : 'bg-red-500'}`}></div>
                    <span className="text-xs text-gray-600 capitalize">
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {decision.decision === 'PENDING' && (
            <div className="flex items-center justify-between pt-4 border-t border-gray-200">
              <button
                onClick={onView}
                className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
              >
                <Eye className="h-4 w-4 mr-2" />
                View Details
              </button>
              <div className="flex items-center space-x-2">
                {canRejectDecisions() ? (
                  <button
                    onClick={() => setShowRejectModal(true)}
                    disabled={isLoading}
                    className="inline-flex items-center px-3 py-2 border border-red-300 shadow-sm text-sm leading-4 font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </button>
                ) : (
                  <div className="flex items-center space-x-1 text-gray-400">
                    <Lock className="h-3 w-3" />
                    <span className="text-xs">No reject permission</span>
                  </div>
                )}
                
                {canApproveDecisions() ? (
                  <button
                    onClick={onApprove}
                    disabled={isLoading}
                    className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                  >
                    {isLoading ? (
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    Approve
                  </button>
                ) : (
                  <div className="flex items-center space-x-1 text-gray-400">
                    <Lock className="h-3 w-3" />
                    <span className="text-xs">No approve permission</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Reject Modal */}
      {showRejectModal && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
            <div className="mt-3">
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Reject Decision
              </h3>
              <p className="text-sm text-gray-500 mb-4">
                Please provide a detailed reason for rejecting this consolidation decision (minimum 10 characters).
              </p>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Enter rejection reason..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                rows={3}
              />
              <div className="text-xs text-gray-500 mt-1">
                {rejectReason.length}/10 characters minimum
              </div>
              <div className="flex items-center justify-end space-x-3 mt-4">
                <button
                  onClick={() => setShowRejectModal(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={!rejectReason.trim() || rejectReason.length < 10}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-md hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 disabled:opacity-50"
                >
                  Reject Decision
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}