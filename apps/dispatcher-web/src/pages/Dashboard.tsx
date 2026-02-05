import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Truck,
  Package,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { MetricCard } from '../components/MetricCard';
import { RecentDecisions } from '../components/RecentDecisions';
import { SystemAlerts } from '../components/SystemAlerts';
import { PerformanceChart } from '../components/PerformanceChart';
import { api } from '../services/api';

export function Dashboard() {
  const { data: dashboardData, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: api.getDashboardData,
    refetchInterval: 5000, // Refresh every 5 seconds for real-time updates
  });

  if (isLoading) {
    return (
      <div className="animate-pulse">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white overflow-hidden shadow rounded-lg">
              <div className="p-5">
                <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-1/2"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const metrics = [
    {
      title: 'Active Vehicles',
      value: dashboardData?.activeVehicles || 0,
      icon: Truck,
      color: 'blue' as const,
      change: '+5.2%',
      changeType: 'increase' as const,
    },
    {
      title: 'Pending Decisions',
      value: dashboardData?.pendingDecisions || 0,
      icon: Clock,
      color: 'yellow' as const,
      change: '-12.3%',
      changeType: 'decrease' as const,
    },
    {
      title: 'Successful Consolidations',
      value: dashboardData?.successfulConsolidations || 0,
      icon: CheckCircle,
      color: 'green' as const,
      change: '+18.7%',
      changeType: 'increase' as const,
    },
    {
      title: 'SLA Violations',
      value: dashboardData?.slaViolations || 0,
      icon: AlertTriangle,
      color: 'red' as const,
      change: '-8.1%',
      changeType: 'decrease' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-500">
          Real-time overview of your consolidation operations
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.title} {...metric} />
        ))}
      </div>

      {/* Charts and data */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Performance Chart */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Consolidation Performance
              </h3>
              <TrendingUp className="h-5 w-5 text-gray-400" />
            </div>
            <PerformanceChart data={dashboardData?.performanceData || []} />
          </div>
        </div>

        {/* Recent Decisions */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Recent Decisions
            </h3>
            <RecentDecisions decisions={dashboardData?.recentDecisions || []} />
          </div>
        </div>
      </div>

      {/* System Alerts */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            System Alerts
          </h3>
          <SystemAlerts alerts={dashboardData?.systemAlerts || []} />
        </div>
      </div>
    </div>
  );
}