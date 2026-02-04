import React from 'react';
import { AlertTriangle, Info, XCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface SystemAlert {
  id: string;
  type: 'warning' | 'error' | 'info';
  message: string;
  timestamp: string;
}

interface SystemAlertsProps {
  alerts: SystemAlert[];
}

export function SystemAlerts({ alerts }: SystemAlertsProps) {
  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'error':
        return <XCircle className="h-5 w-5 text-red-400" />;
      case 'warning':
        return <AlertTriangle className="h-5 w-5 text-yellow-400" />;
      default:
        return <Info className="h-5 w-5 text-blue-400" />;
    }
  };

  const getAlertColor = (type: string) => {
    switch (type) {
      case 'error':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  if (alerts.length === 0) {
    return (
      <div className="text-center py-6">
        <Info className="mx-auto h-8 w-8 text-gray-400" />
        <p className="mt-2 text-sm text-gray-500">No system alerts</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {alerts.slice(0, 5).map((alert) => (
        <div
          key={alert.id}
          className={`rounded-md border p-4 ${getAlertColor(alert.type)}`}
        >
          <div className="flex">
            <div className="flex-shrink-0">{getAlertIcon(alert.type)}</div>
            <div className="ml-3 flex-1">
              <p className="text-sm font-medium text-gray-800">{alert.message}</p>
              <p className="mt-1 text-xs text-gray-600">
                {formatDistanceToNow(new Date(alert.timestamp), { addSuffix: true })}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}