import React, { useState } from 'react';
import { ConsolidationDecision } from '@thuranth/shared-types';
import { 
  X, 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  MapPin,
  Truck,
  Package,
  Clock,
  Shield,
  Lock
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { usePermissions } from '../hooks/usePermissions';

interface DecisionModalProps {
  decision: ConsolidationDecision;
  onClose: () => void;
  onApprove: () => void;
  onReject: (reason: string) => void;
  onOverride: (reason: string) => void;
  isLoading: boolean;
}

export function DecisionModal({ 
  decision, 
  onClose, 
  onApprove, 
  onReject, 
  onOverride, 
  isLoading 
}: DecisionModalProps) {
  const [activeTab, setActiveTab] = useState('overview');
  const [rejectReason, setRejectReason] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [showOverrideForm, setShowOverrideForm] = useState(false);
  const { canApproveDecisions, canRejectDecisions, canOverrideConstraints } = usePermissions();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'APPROVE':
        return <CheckCircle className="h-6 w-6 text-green-500" />;
      case 'REJECT':
        return <XCircle className="h-6 w-6 text-red-500" />;
      default:
        return <Clock className="h-6 w-6 text-yellow-500" />;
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

  const handleReject = () => {
    if (rejectReason.trim() && rejectReason.length >= 10) {
      onReject(rejectReason);
      setShowRejectForm(false);
      setRejectReason('');
    }
  };

  const handleOverride = () => {
    if (overrideReason.trim() && overrideReason.length >= 20) {
      onOverride(overrideReason);
      setShowOverrideForm(false);
      setOverrideReason('');
    }
  };

  const tabs = [
    { id: 'overview', name: 'Overview', icon: Package },
    { id: 'constraints', name: 'Constraints', icon: Shield },
    { id: 'route', name: 'Route Analysis', icon: MapPin },
  ];

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-4 mx-auto p-0 border w-full max-w-4xl shadow-lg rounded-lg bg-white mb-4">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div className="flex items-center space-x-4">
            {getStatusIcon(decision.decision)}
            <div>
              <h2 className="text-xl font-semibold text-gray-900">
                Decision Details - Parcel {decision.parcelId}
              </h2>
              <p className="text-sm text-gray-500">
                Created {formatDistanceToNow(new Date(decision.createdAt), { addSuffix: true })}
              </p>
            </div>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(decision.decision)}`}>
              {decision.decision}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-500"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Parcel Information</h3>
                  <dl className="space-y-3">
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Parcel ID</dt>
                      <dd className="text-sm text-gray-900">{decision.parcelId}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Request ID</dt>
                      <dd className="text-sm text-gray-900">{decision.requestId}</dd>
                    </div>
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Confidence Score</dt>
                      <dd className="text-sm text-gray-900">
                        {Math.round(decision.confidenceScore * 100)}%
                      </dd>
                    </div>
                  </dl>
                </div>

                {decision.vehicleId && (
                  <div>
                    <h3 className="text-lg font-medium text-gray-900 mb-4">Vehicle Information</h3>
                    <dl className="space-y-3">
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Vehicle ID</dt>
                        <dd className="text-sm text-gray-900">{decision.vehicleId}</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-gray-500">Estimated Savings</dt>
                        <dd className="text-sm text-gray-900">
                          {decision.estimatedSavings ? `$${decision.estimatedSavings.operationalCost?.toFixed(2) || '0.00'}` : 'N/A'}
                        </dd>
                      </div>
                    </dl>
                  </div>
                )}
              </div>

              {decision.riskAssessment && (
                <div>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">Risk Assessment</h3>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="text-center">
                        <div className="text-2xl font-bold text-blue-600">
                          {decision.riskAssessment.slaRisk || 'Low'}
                        </div>
                        <div className="text-sm text-gray-500">SLA Risk</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-green-600">
                          {decision.riskAssessment.capacityRisk || 'Low'}
                        </div>
                        <div className="text-sm text-gray-500">Capacity Risk</div>
                      </div>
                      <div className="text-center">
                        <div className="text-2xl font-bold text-yellow-600">
                          {decision.riskAssessment.routeRisk || 'Low'}
                        </div>
                        <div className="text-sm text-gray-500">Route Risk</div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'constraints' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">Constraint Analysis</h3>
              {decision.constraintAnalysis ? (
                <div className="space-y-4">
                  {Object.entries(decision.constraintAnalysis).map(([key, result]) => (
                    <div key={key} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <div className={`w-4 h-4 rounded-full ${(result as any).passed ? 'bg-green-500' : 'bg-red-500'}`}></div>
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 capitalize">
                            {key.replace(/([A-Z])/g, ' $1').trim()}
                          </h4>
                          <p className="text-sm text-gray-500">
                            {(result as any).message || ((result as any).passed ? 'Constraint satisfied' : 'Constraint violated')}
                          </p>
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                        (result as any).passed ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {(result as any).passed ? 'PASS' : 'FAIL'}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-gray-500">No constraint analysis available</p>
              )}
            </div>
          )}

          {activeTab === 'route' && (
            <div className="space-y-6">
              <h3 className="text-lg font-medium text-gray-900">Route Analysis</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-gray-500 text-center py-8">
                  Route visualization would be displayed here with Google Maps integration
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        {decision.decision === 'PENDING' && (
          <div className="flex items-center justify-between px-6 py-4 bg-gray-50 border-t border-gray-200 rounded-b-lg">
            <div className="flex items-center space-x-3">
              {canOverrideConstraints() ? (
                showOverrideForm ? (
                  <div className="flex flex-col space-y-2">
                    <textarea
                      placeholder="Override justification (minimum 20 characters required)..."
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 min-w-[300px]"
                      rows={2}
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleOverride}
                        disabled={!overrideReason.trim() || overrideReason.length < 20 || isLoading}
                        className="px-3 py-2 text-sm font-medium text-white bg-orange-600 rounded-md hover:bg-orange-700 disabled:opacity-50"
                      >
                        Override ({overrideReason.length}/20)
                      </button>
                      <button
                        onClick={() => setShowOverrideForm(false)}
                        className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowOverrideForm(true)}
                    className="inline-flex items-center px-3 py-2 border border-orange-300 shadow-sm text-sm leading-4 font-medium rounded-md text-orange-700 bg-white hover:bg-orange-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500"
                  >
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Override Constraints
                  </button>
                )
              ) : (
                <div className="flex items-center space-x-2 text-gray-500">
                  <Lock className="h-4 w-4" />
                  <span className="text-sm">Override requires elevated permissions</span>
                </div>
              )}
            </div>

            <div className="flex items-center space-x-3">
              {canRejectDecisions() && (
                showRejectForm ? (
                  <div className="flex flex-col space-y-2">
                    <textarea
                      placeholder="Rejection reason (minimum 10 characters required)..."
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-red-500 min-w-[300px]"
                      rows={2}
                    />
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleReject}
                        disabled={!rejectReason.trim() || rejectReason.length < 10 || isLoading}
                        className="px-3 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700 disabled:opacity-50"
                      >
                        Reject ({rejectReason.length}/10)
                      </button>
                      <button
                        onClick={() => setShowRejectForm(false)}
                        className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowRejectForm(true)}
                    className="inline-flex items-center px-4 py-2 border border-red-300 shadow-sm text-sm font-medium rounded-md text-red-700 bg-white hover:bg-red-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject
                  </button>
                )
              )}
              
              {canApproveDecisions() && (
                <button
                  onClick={onApprove}
                  disabled={isLoading}
                  className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-green-600 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <CheckCircle className="h-4 w-4 mr-2" />
                  )}
                  Approve
                </button>
              )}
              
              {!canApproveDecisions() && !canRejectDecisions() && (
                <div className="flex items-center space-x-2 text-gray-500">
                  <Lock className="h-4 w-4" />
                  <span className="text-sm">Decision actions require appropriate permissions</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}