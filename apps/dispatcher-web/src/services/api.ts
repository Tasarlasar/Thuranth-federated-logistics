import axios from 'axios';
import { ConsolidationDecision, DecisionType } from '@thuranth/shared-types';
import { API_BASE_URL } from '../config/api';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add auth token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Log API calls for debugging
  console.log(`🔗 API Call: ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`);
  
  return config;
});

// Handle auth errors and API responses
apiClient.interceptors.response.use(
  (response) => {
    console.log(`✅ API Success: ${response.config.method?.toUpperCase()} ${response.config.url}`, response.status);
    return response;
  },
  (error) => {
    console.error(`❌ API Error: ${error.config?.method?.toUpperCase()} ${error.config?.url}`, error.response?.status, error.message);
    
    if (error.response?.status === 401) {
      localStorage.removeItem('auth_token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface DashboardData {
  activeVehicles: number;
  pendingDecisions: number;
  successfulConsolidations: number;
  slaViolations: number;
  performanceData: Array<{
    date: string;
    consolidations: number;
    savings: number;
  }>;
  recentDecisions: ConsolidationDecision[];
  systemAlerts: Array<{
    id: string;
    type: 'warning' | 'error' | 'info';
    message: string;
    timestamp: string;
  }>;
}

export interface DecisionFilters {
  status: string;
  priority: string;
  search: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface User {
  id: string;
  email: string;
  name: string;
  role: string;
  permissions: string[];
}

export interface LoginResponse {
  user: User;
  token: string;
}

export const api = {
  // Authentication
  login: async (email: string, password: string): Promise<LoginResponse> => {
    const response = await apiClient.post('/auth/login', { email, password });
    return response.data;
  },

  getCurrentUser: async (): Promise<User> => {
    const response = await apiClient.get('/auth/me');
    return response.data;
  },

  // Dashboard
  getDashboardData: async (): Promise<DashboardData> => {
    const response = await apiClient.get('/dashboard');
    return response.data;
  },

  // Decisions
  getDecisions: async (filters: DecisionFilters): Promise<ConsolidationDecision[]> => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== 'all') {
        params.append(key, value);
      }
    });
    
    const response = await apiClient.get(`/decisions?${params.toString()}`);
    return response.data.decisions || [];
  },

  getDecision: async (id: string): Promise<ConsolidationDecision> => {
    const response = await apiClient.get(`/decisions`);
    const decisions = response.data.decisions || [];
    const decision = decisions.find((d: any) => d.id === id);
    if (!decision) {
      throw new Error('Decision not found');
    }
    return decision;
  },

  approveDecision: async (id: string): Promise<void> => {
    await apiClient.post(`/decisions/${id}/approve`, {
      dispatcherId: 'dispatcher-001',
      notes: 'Approved via dashboard'
    });
  },

  rejectDecision: async (id: string, reason: string): Promise<void> => {
    await apiClient.post(`/decisions/${id}/reject`, { 
      dispatcherId: 'dispatcher-001',
      reason 
    });
  },

  overrideDecision: async (id: string, reason: string): Promise<void> => {
    await apiClient.post(`/decisions/${id}/approve`, { 
      dispatcherId: 'dispatcher-001',
      notes: `Override: ${reason}` 
    });
  },

  // Vehicles
  getVehicles: async () => {
    const response = await apiClient.get('/vehicles');
    return response.data;
  },

  getVehicleLocation: async (vehicleId: string) => {
    const response = await apiClient.get('/vehicles');
    const vehicles = response.data.vehicles || [];
    const vehicle = vehicles.find((v: any) => v.id === vehicleId);
    return vehicle?.currentLocation || null;
  },

  // Configuration
  getConfiguration: async () => {
    const response = await apiClient.get('/configuration');
    return response.data.configuration;
  },

  updateConfiguration: async (config: any) => {
    const response = await apiClient.put('/configuration', { configuration: config });
    return response.data;
  },

  // Notifications
  sendDriverNotification: async (notification: any) => {
    const response = await apiClient.post('/notifications/driver', notification);
    return response.data;
  },
};