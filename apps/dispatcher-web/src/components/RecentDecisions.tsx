import React from 'react';
import { ConsolidationDecision } from '@thuranth/shared-types';
import { CheckCircle, XCircle, Clock, ArrowRight } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface RecentDecisionsProps {
  decisions: ConsolidationDecision[];
}

export function RecentDecisions({ decisions }: RecentDecisionsProps) {
  const getStatusIcon = (decision: string) => {
    switch (decision) {
      case 'APPROVE':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'REJECT':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-yellow-500" />;
    }
  };

  const getStatusColor = (decision: string) => {
    switch (decision) {
      case 'APPROVE':
        return 'text-green-600 bg-green-50';
      case 'REJECT':
        return 'text-red-600 bg-red-50';
      default:
        return 'text-yellow-600 bg-yellow-50';
    }
  };

  if (decisions.length === 0) {
    return (
      <div className="text-center py-6">
        <Clock className="mx-auto h-8 w-8 text-gray-400" />
        <p className="mt-2 text-sm text-gray-500">No recent decisions</p>
      </div>
    );
  }

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {decisions.slice(0, 5).map((decision, index) => (
          <li key={decision.id}>
            <div className="relative pb-8">
              {index !== decisions.length - 1 && index !== 4 && (
                <span
                  className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                  aria-hidden="true"
                />
              )}
              <div className="relative flex space-x-3">
                <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100">
                  {getStatusIcon(decision.decision)}
                </div>
                <div className="flex min-w-0 flex-1 justify-between space-x-4 pt-1.5">
                  <div>
                    <p className="text-sm text-gray-500">
                      Parcel{' '}
                      <span className="font-medium text-gray-900">{decision.parcelId}</span>
                      {decision.vehicleId && (
                        <>
                          {' '}
                          <ArrowRight className="inline h-3 w-3 mx-1" />
                          Vehicle{' '}
                          <span className="font-medium text-gray-900">{decision.vehicleId}</span>
                        </>
                      )}
                    </p>
                    <div className="mt-1">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
                          decision.decision
                        )}`}
                      >
                        {decision.decision}
                      </span>
                      {decision.confidenceScore && (
                        <span className="ml-2 text-xs text-gray-500">
                          Confidence: {Math.round(decision.confidenceScore * 100)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="whitespace-nowrap text-right text-sm text-gray-500">
                    {formatDistanceToNow(new Date(decision.createdAt), { addSuffix: true })}
                  </div>
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}