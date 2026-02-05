import React, { useState, useEffect } from 'react';
import { Shield, Clock, CheckCircle, AlertCircle, Eye, FileText, TrendingUp } from 'lucide-react';

interface BlockchainData {
  trackingId: string;
  status: string;
  custodyChain: Array<{
    organization: string;
    custodian: string;
    timestamp: string;
    action: string;
    location: string;
    txId: string;
    proofHash: string;
  }>;
  createdAt: string;
  slaDeadline: string;
  deliveredAt?: string;
}

interface BlockchainHistory {
  txId: string;
  timestamp: string;
  isDelete: boolean;
  value: BlockchainData;
}

interface VerificationResult {
  trackingId: string;
  isValid: boolean;
  totalRecords: number;
  validationResults: Array<{
    index: number;
    action: string;
    custodian: string;
    timestamp: string;
    isValid: boolean;
    expectedHash: string;
    actualHash: string;
  }>;
}

interface ComplianceReport {
  trackingId: string;
  currentStatus: string;
  slaDeadline: string;
  isOnTime: boolean;
  custodyTransfers: number;
  organizations: string[];
  totalTransitTime: number;
  complianceScore: number;
}

interface BlockchainVerificationProps {
  trackingId: string;
  className?: string;
}

export function BlockchainVerification({ trackingId, className = '' }: BlockchainVerificationProps) {
  const [blockchainData, setBlockchainData] = useState<BlockchainData | null>(null);
  const [history, setHistory] = useState<BlockchainHistory[]>([]);
  const [verification, setVerification] = useState<VerificationResult | null>(null);
  const [compliance, setCompliance] = useState<ComplianceReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'history' | 'verification' | 'compliance'>('overview');

  useEffect(() => {
    if (trackingId) {
      fetchBlockchainData();
    }
  }, [trackingId]);

  const fetchBlockchainData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Fetch parcel data
      const parcelResponse = await fetch(`/api/blockchain/parcels/${trackingId}`);
      if (parcelResponse.ok) {
        const parcelData = await parcelResponse.json();
        setBlockchainData(parcelData.data);
      }

      // Fetch history
      const historyResponse = await fetch(`/api/blockchain/parcels/${trackingId}/history`);
      if (historyResponse.ok) {
        const historyData = await historyResponse.json();
        setHistory(historyData.data || []);
      }

      // Fetch verification
      const verificationResponse = await fetch(`/api/blockchain/parcels/${trackingId}/verify`);
      if (verificationResponse.ok) {
        const verificationData = await verificationResponse.json();
        setVerification(verificationData.data);
      }

      // Fetch compliance report
      const complianceResponse = await fetch(`/api/blockchain/parcels/${trackingId}/compliance`);
      if (complianceResponse.ok) {
        const complianceData = await complianceResponse.json();
        setCompliance(complianceData.data);
      }

    } catch (err) {
      setError('Failed to fetch blockchain data: ' + (err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  const formatDuration = (milliseconds: number) => {
    const hours = Math.floor(milliseconds / (1000 * 60 * 60));
    const minutes = Math.floor((milliseconds % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="animate-pulse">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-6 h-6 bg-gray-200 rounded"></div>
            <div className="h-6 bg-gray-200 rounded w-48"></div>
          </div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-1/2"></div>
            <div className="h-4 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="flex items-center space-x-3 text-red-600">
          <AlertCircle className="h-5 w-5" />
          <span className="font-medium">Blockchain Verification Error</span>
        </div>
        <p className="text-red-600 text-sm mt-2">{error}</p>
        <button
          onClick={fetchBlockchainData}
          className="mt-3 text-sm text-red-600 hover:text-red-500 underline"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!blockchainData) {
    return (
      <div className={`bg-white rounded-lg shadow-sm border border-gray-200 p-6 ${className}`}>
        <div className="flex items-center space-x-3 text-gray-500">
          <Shield className="h-5 w-5" />
          <span className="font-medium">No Blockchain Data</span>
        </div>
        <p className="text-gray-500 text-sm mt-2">
          This parcel has not been recorded on the blockchain yet.
        </p>
      </div>
    );
  }

  return (
    <div className={`bg-white rounded-lg shadow-sm border border-gray-200 ${className}`}>
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Shield className="h-6 w-6 text-green-600" />
            <div>
              <h3 className="text-lg font-medium text-gray-900">🔗 Blockchain Verification</h3>
              <p className="text-sm text-gray-500">Immutable audit trail and compliance tracking</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span className="text-sm font-medium text-green-600">Verified</span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8 px-6">
          {[
            { id: 'overview', label: 'Overview', icon: Eye },
            { id: 'history', label: 'History', icon: Clock },
            { id: 'verification', label: 'Verification', icon: Shield },
            { id: 'compliance', label: 'Compliance', icon: FileText }
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id as any)}
              className={`py-3 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                activeTab === id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="p-6">
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-medium text-gray-900 mb-3">Blockchain Record</h4>
                <div className="space-y-2 text-sm">
                  <div><span className="font-medium">Tracking ID:</span> {blockchainData.trackingId}</div>
                  <div><span className="font-medium">Status:</span> {blockchainData.status}</div>
                  <div><span className="font-medium">Created:</span> {formatTimestamp(blockchainData.createdAt)}</div>
                  <div><span className="font-medium">SLA Deadline:</span> {formatTimestamp(blockchainData.slaDeadline)}</div>
                  {blockchainData.deliveredAt && (
                    <div><span className="font-medium">Delivered:</span> {formatTimestamp(blockchainData.deliveredAt)}</div>
                  )}
                </div>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-3">Custody Chain</h4>
                <div className="space-y-2 text-sm">
                  <div><span className="font-medium">Total Transfers:</span> {blockchainData.custodyChain.length}</div>
                  <div><span className="font-medium">Organizations:</span> {[...new Set(blockchainData.custodyChain.map(c => c.organization))].length}</div>
                  <div><span className="font-medium">Current Custodian:</span> {blockchainData.custodyChain[blockchainData.custodyChain.length - 1]?.custodian}</div>
                </div>
              </div>
            </div>

            {/* Recent Custody Chain */}
            <div>
              <h4 className="font-medium text-gray-900 mb-3">Recent Custody Transfers</h4>
              <div className="space-y-3">
                {blockchainData.custodyChain.slice(-3).reverse().map((record, index) => (
                  <div key={index} className="flex items-center space-x-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-shrink-0">
                      <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-xs font-medium text-blue-600">{blockchainData.custodyChain.length - index}</span>
                      </div>
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center space-x-2">
                        <span className="font-medium text-gray-900">{record.action.replace(/_/g, ' ')}</span>
                        <span className="text-gray-500">•</span>
                        <span className="text-gray-600">{record.organization}</span>
                      </div>
                      <div className="text-sm text-gray-500">
                        {record.location} • {formatTimestamp(record.timestamp)}
                      </div>
                    </div>
                    <div className="text-xs text-gray-400 font-mono">
                      {record.txId.substring(0, 8)}...
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'history' && (
          <div className="space-y-4">
            <h4 className="font-medium text-gray-900">Complete Transaction History</h4>
            <div className="space-y-3">
              {history.map((record, index) => (
                <div key={index} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium text-gray-900">Transaction #{history.length - index}</span>
                    <span className="text-xs text-gray-500 font-mono">{record.txId}</span>
                  </div>
                  <div className="text-sm text-gray-600">
                    <div><span className="font-medium">Timestamp:</span> {formatTimestamp(record.timestamp)}</div>
                    <div><span className="font-medium">Status:</span> {record.value.status}</div>
                    <div><span className="font-medium">Action:</span> {record.isDelete ? 'Deleted' : 'Updated'}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'verification' && verification && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Custody Chain Verification</h4>
              <div className={`flex items-center space-x-2 ${verification.isValid ? 'text-green-600' : 'text-red-600'}`}>
                {verification.isValid ? <CheckCircle className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
                <span className="font-medium">{verification.isValid ? 'Valid' : 'Invalid'}</span>
              </div>
            </div>

            <div className="bg-gray-50 rounded-lg p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="font-medium">Total Records:</span> {verification.totalRecords}</div>
                <div><span className="font-medium">Valid Records:</span> {verification.validationResults.filter(r => r.isValid).length}</div>
              </div>
            </div>

            <div className="space-y-3">
              {verification.validationResults.map((result, index) => (
                <div key={index} className={`border rounded-lg p-4 ${result.isValid ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-medium">{result.action.replace(/_/g, ' ')}</span>
                    <div className={`flex items-center space-x-2 ${result.isValid ? 'text-green-600' : 'text-red-600'}`}>
                      {result.isValid ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                      <span className="text-sm font-medium">{result.isValid ? 'Valid' : 'Invalid'}</span>
                    </div>
                  </div>
                  <div className="text-sm text-gray-600">
                    <div><span className="font-medium">Custodian:</span> {result.custodian}</div>
                    <div><span className="font-medium">Timestamp:</span> {formatTimestamp(result.timestamp)}</div>
                    {!result.isValid && (
                      <div className="mt-2 text-red-600">
                        <div><span className="font-medium">Expected Hash:</span> {result.expectedHash}</div>
                        <div><span className="font-medium">Actual Hash:</span> {result.actualHash}</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'compliance' && compliance && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-gray-900">Compliance Report</h4>
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-blue-600" />
                <span className="font-medium text-blue-600">Score: {compliance.complianceScore}/100</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 mb-2">SLA Performance</h5>
                  <div className={`flex items-center space-x-2 ${compliance.isOnTime ? 'text-green-600' : 'text-red-600'}`}>
                    {compliance.isOnTime ? <CheckCircle className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                    <span className="font-medium">{compliance.isOnTime ? 'On Time' : 'Late'}</span>
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Deadline: {formatTimestamp(compliance.slaDeadline)}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 mb-2">Transit Time</h5>
                  <div className="text-lg font-medium text-blue-600">
                    {formatDuration(compliance.totalTransitTime)}
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-gray-50 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 mb-2">Custody Transfers</h5>
                  <div className="text-lg font-medium text-blue-600">
                    {compliance.custodyTransfers}
                  </div>
                  <div className="text-sm text-gray-600">
                    Organizations: {compliance.organizations.join(', ')}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <h5 className="font-medium text-gray-900 mb-2">Current Status</h5>
                  <div className="text-lg font-medium text-gray-900">
                    {compliance.currentStatus.replace(/_/g, ' ')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}