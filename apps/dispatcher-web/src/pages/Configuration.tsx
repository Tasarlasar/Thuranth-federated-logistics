import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-hot-toast';
import { Save, RotateCcw, Settings } from 'lucide-react';
import { api } from '../services/api';

interface ConfigSection {
  id: string;
  title: string;
  description: string;
  settings: ConfigSetting[];
}

interface ConfigSetting {
  key: string;
  label: string;
  type: 'number' | 'boolean' | 'text' | 'select';
  value: any;
  options?: { label: string; value: any }[];
  min?: number;
  max?: number;
  unit?: string;
  description?: string;
}

export function Configuration() {
  const [hasChanges, setHasChanges] = useState(false);
  const [config, setConfig] = useState<ConfigSection[]>([]);
  const queryClient = useQueryClient();

  const { data: configData, isLoading } = useQuery({
    queryKey: ['configuration'],
    queryFn: api.getConfiguration,
    onSuccess: (data) => {
      setConfig(data);
    },
  });

  const updateMutation = useMutation({
    mutationFn: api.updateConfiguration,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['configuration'] });
      toast.success('Configuration updated successfully');
      setHasChanges(false);
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update configuration');
    },
  });

  const handleSettingChange = (sectionId: string, settingKey: string, value: any) => {
    setConfig(prev => prev.map(section => 
      section.id === sectionId 
        ? {
            ...section,
            settings: section.settings.map(setting =>
              setting.key === settingKey ? { ...setting, value } : setting
            )
          }
        : section
    ));
    setHasChanges(true);
  };

  const handleSave = () => {
    const configObject = config.reduce((acc, section) => {
      acc[section.id] = section.settings.reduce((sectionAcc, setting) => {
        sectionAcc[setting.key] = setting.value;
        return sectionAcc;
      }, {} as any);
      return acc;
    }, {} as any);

    updateMutation.mutate(configObject);
  };

  const handleReset = () => {
    setConfig(configData || []);
    setHasChanges(false);
  };

  const renderSetting = (sectionId: string, setting: ConfigSetting) => {
    const commonProps = {
      id: `${sectionId}-${setting.key}`,
      value: setting.value,
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const target = e.target as HTMLInputElement;
        const value = setting.type === 'number' ? parseFloat(target.value) : 
                     setting.type === 'boolean' ? target.checked : 
                     target.value;
        handleSettingChange(sectionId, setting.key, value);
      },
      className: "mt-1 block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm",
    };

    switch (setting.type) {
      case 'number':
        return (
          <input
            type="number"
            min={setting.min}
            max={setting.max}
            step={setting.key.includes('percentage') ? 0.01 : 1}
            {...commonProps}
          />
        );
      case 'boolean':
        return (
          <input
            type="checkbox"
            checked={setting.value}
            onChange={(e) => handleSettingChange(sectionId, setting.key, e.target.checked)}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
        );
      case 'select':
        return (
          <select {...commonProps}>
            {setting.options?.map(option => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        );
      default:
        return <input type="text" {...commonProps} />;
    }
  };

  if (isLoading) {
    return (
      <div className="animate-pulse space-y-6">
        <div className="h-8 bg-gray-200 rounded w-1/4"></div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="bg-white shadow rounded-lg p-6">
            <div className="h-6 bg-gray-200 rounded w-1/3 mb-4"></div>
            <div className="space-y-4">
              {[...Array(4)].map((_, j) => (
                <div key={j} className="h-4 bg-gray-200 rounded w-full"></div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  }

  // Default configuration if none exists
  const defaultConfig: ConfigSection[] = [
    {
      id: 'constraints',
      title: 'Constraint Parameters',
      description: 'Configure hard constraints for consolidation decisions',
      settings: [
        {
          key: 'maxRouteDeviation',
          label: 'Maximum Route Deviation',
          type: 'number',
          value: 15,
          min: 5,
          max: 30,
          unit: 'minutes',
          description: 'Maximum additional travel time allowed for consolidation',
        },
        {
          key: 'slaBufferPercentage',
          label: 'SLA Safety Buffer',
          type: 'number',
          value: 0.2,
          min: 0.1,
          max: 0.5,
          unit: '%',
          description: 'Safety margin to maintain for SLA compliance',
        },
        {
          key: 'maxCapacityUtilization',
          label: 'Maximum Capacity Utilization',
          type: 'number',
          value: 0.9,
          min: 0.7,
          max: 1.0,
          unit: '%',
          description: 'Maximum vehicle capacity utilization allowed',
        },
        {
          key: 'minTrustScore',
          label: 'Minimum Trust Score',
          type: 'number',
          value: 0.7,
          min: 0.5,
          max: 1.0,
          unit: '',
          description: 'Minimum partner trust score required for consolidation',
        },
      ],
    },
    {
      id: 'vehicle_types',
      title: 'Vehicle Type Settings',
      description: 'Configure constraints specific to vehicle types',
      settings: [
        {
          key: 'twoWheelerMaxDeviation',
          label: '2W Max Route Deviation',
          type: 'number',
          value: 10,
          min: 5,
          max: 20,
          unit: 'minutes',
          description: 'Maximum route deviation for two-wheelers',
        },
        {
          key: 'fourWheelerMaxDeviation',
          label: '4W Max Route Deviation',
          type: 'number',
          value: 20,
          min: 10,
          max: 40,
          unit: 'minutes',
          description: 'Maximum route deviation for four-wheelers',
        },
        {
          key: 'twoWheelerMaxCapacity',
          label: '2W Max Capacity Utilization',
          type: 'number',
          value: 0.8,
          min: 0.6,
          max: 0.9,
          unit: '%',
          description: 'Maximum capacity utilization for two-wheelers',
        },
        {
          key: 'fourWheelerMaxCapacity',
          label: '4W Max Capacity Utilization',
          type: 'number',
          value: 0.95,
          min: 0.8,
          max: 1.0,
          unit: '%',
          description: 'Maximum capacity utilization for four-wheelers',
        },
      ],
    },
    {
      id: 'system',
      title: 'System Settings',
      description: 'General system configuration options',
      settings: [
        {
          key: 'shadowMode',
          label: 'Shadow Mode',
          type: 'boolean',
          value: false,
          description: 'Enable shadow mode for testing decisions without execution',
        },
        {
          key: 'autoApprovalThreshold',
          label: 'Auto-approval Confidence Threshold',
          type: 'number',
          value: 0.95,
          min: 0.8,
          max: 1.0,
          unit: '',
          description: 'Confidence score threshold for automatic approval',
        },
        {
          key: 'decisionTimeout',
          label: 'Decision Timeout',
          type: 'number',
          value: 300,
          min: 60,
          max: 600,
          unit: 'seconds',
          description: 'Maximum time to wait for dispatcher decision',
        },
        {
          key: 'realTimeUpdateInterval',
          label: 'Real-time Update Interval',
          type: 'number',
          value: 30,
          min: 10,
          max: 120,
          unit: 'seconds',
          description: 'Interval for real-time data updates',
        },
      ],
    },
  ];

  const displayConfig = config.length > 0 ? config : defaultConfig;

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Configuration</h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage system parameters and constraints
          </p>
        </div>
        <div className="flex items-center space-x-3">
          {hasChanges && (
            <button
              onClick={handleReset}
              className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset
            </button>
          )}
          <button
            onClick={handleSave}
            disabled={!hasChanges || updateMutation.isLoading}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {updateMutation.isLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            ) : (
              <Save className="h-4 w-4 mr-2" />
            )}
            Save Changes
          </button>
        </div>
      </div>

      {/* Configuration sections */}
      <div className="space-y-6">
        {displayConfig.map((section) => (
          <div key={section.id} className="bg-white shadow rounded-lg">
            <div className="px-6 py-4 border-b border-gray-200">
              <div className="flex items-center">
                <Settings className="h-5 w-5 text-gray-400 mr-2" />
                <h3 className="text-lg font-medium text-gray-900">{section.title}</h3>
              </div>
              <p className="mt-1 text-sm text-gray-500">{section.description}</p>
            </div>
            <div className="px-6 py-4">
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {section.settings.map((setting) => (
                  <div key={setting.key}>
                    <label
                      htmlFor={`${section.id}-${setting.key}`}
                      className="block text-sm font-medium text-gray-700"
                    >
                      {setting.label}
                      {setting.unit && (
                        <span className="text-gray-500 ml-1">({setting.unit})</span>
                      )}
                    </label>
                    {renderSetting(section.id, setting)}
                    {setting.description && (
                      <p className="mt-1 text-xs text-gray-500">{setting.description}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}