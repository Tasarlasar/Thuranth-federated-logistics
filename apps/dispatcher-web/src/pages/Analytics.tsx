import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { TrendingUp, TrendingDown, DollarSign, Truck, Package, Clock } from 'lucide-react';
import { api } from '../services/api';
import { MetricCard } from '../components/MetricCard';
import { PerformanceChart } from '../components/PerformanceChart';

export function Analytics() {
  const { data: analyticsData, isLoading } = useQuery({
    queryKey: ['analytics'],
    queryFn: api.getDashboardData, // Reuse dashboard data for now
    refetchInterval: 60000, // Refresh every minute
  });

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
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
      title: 'Total Savings',
      value: `$${(analyticsData?.performanceData?.reduce((sum: number, item: any) => sum + item.savings, 0) || 0).toFixed(2)}`,
      icon: DollarSign,
      color: 'green' as const,
      change: '+15.3%',
      changeType: 'increase' as const,
    },
    {
      title: 'Consolidation Rate',
      value: '78%',
      icon: Package,
      color: 'blue' as const,
      change: '+5.2%',
      changeType: 'increase' as const,
    },
    {
      title: 'Avg Response Time',
      value: '2.3s',
      icon: Clock,
      color: 'yellow' as const,
      change: '-0.8s',
      changeType: 'decrease' as const,
    },
    {
      title: 'Vehicle Utilization',
      value: '85%',
      icon: Truck,
      color: 'blue' as const,
      change: '+12.1%',
      changeType: 'increase' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Analytics</h1>
        <p className="mt-1 text-sm text-gray-500">
          Performance metrics and insights
        </p>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <MetricCard key={metric.title} {...metric} />
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Performance Trend */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-medium text-gray-900">
                Performance Trend
              </h3>
              <TrendingUp className="h-5 w-5 text-gray-400" />
            </div>
            <PerformanceChart data={analyticsData?.performanceData || []} />
          </div>
        </div>

        {/* Efficiency Metrics */}
        <div className="bg-white overflow-hidden shadow rounded-lg">
          <div className="p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4">
              Efficiency Metrics
            </h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Decision Accuracy
                </span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-2">
                    <div className="bg-green-600 h-2 rounded-full" style={{ width: '94%' }}></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">94%</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  SLA Compliance
                </span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-2">
                    <div className="bg-blue-600 h-2 rounded-full" style={{ width: '98%' }}></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">98%</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Cost Reduction
                </span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-2">
                    <div className="bg-yellow-600 h-2 rounded-full" style={{ width: '76%' }}></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">76%</span>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-500">
                  Driver Satisfaction
                </span>
                <div className="flex items-center">
                  <div className="w-32 bg-gray-200 rounded-full h-2 mr-2">
                    <div className="bg-green-600 h-2 rounded-full" style={{ width: '89%' }}></div>
                  </div>
                  <span className="text-sm font-medium text-gray-900">89%</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Detailed Analytics */}
      <div className="bg-white overflow-hidden shadow rounded-lg">
        <div className="p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">
            Consolidation Breakdown
          </h3>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time Period
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total Decisions
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Approved
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Rejected
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Success Rate
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Savings
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    Last 24 Hours
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">156</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">124</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">32</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">79.5%</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">$2,340</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    Last 7 Days
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">1,089</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">847</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">242</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">77.8%</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">$16,780</td>
                </tr>
                <tr>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    Last 30 Days
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">4,672</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">3,645</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">1,027</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">78.0%</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">$72,150</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}