import axios, { AxiosInstance, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';

interface LoginResponse {
  token: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    driverId: string;
    partnerId: string;
  };
}

interface DriverStatus {
  isOnDuty: boolean;
  currentLocation?: {
    latitude: number;
    longitude: number;
  };
  lastUpdated: string;
}

interface Route {
  id: string;
  parcels: Array<{
    id: string;
    trackingNumber: string;
    destination: {
      address: string;
      latitude: number;
      longitude: number;
    };
    estimatedDeliveryTime: string;
    status: string;
  }>;
  estimatedDuration: number;
  estimatedDistance: number;
}

class ApiService {
  private client: AxiosInstance;
  private offlineStorageCallback: ((type: 'pickup' | 'delivery' | 'feedback', data: any) => Promise<string>) | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api',
      timeout: 10000,
    });

    // Request interceptor to add auth token
    this.client.interceptors.request.use(
      async (config) => {
        const token = await SecureStore.getItemAsync('auth_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle token refresh
    this.client.interceptors.response.use(
      (response) => response,
      async (error) => {
        if (error.response?.status === 401) {
          await SecureStore.deleteItemAsync('auth_token');
          // Redirect to login or refresh token
        }
        return Promise.reject(error);
      }
    );
  }

  setOfflineStorageCallback(callback: (type: 'pickup' | 'delivery' | 'feedback', data: any) => Promise<string>) {
    this.offlineStorageCallback = callback;
  }

  private async isOnline(): Promise<boolean> {
    const netInfo = await NetInfo.fetch();
    return netInfo.isConnected === true;
  }

  // Authentication
  async login(email: string, password: string): Promise<LoginResponse> {
    const response: AxiosResponse<LoginResponse> = await this.client.post('/auth/login', {
      email,
      password,
    });
    return response.data;
  }

  async refreshToken(): Promise<{ token: string }> {
    const response = await this.client.post('/auth/refresh');
    return response.data;
  }

  async getCurrentUser() {
    const response = await this.client.get('/auth/me');
    return response.data;
  }

  // Driver Status
  async getDriverStatus(driverId: string): Promise<DriverStatus> {
    const response = await this.client.get(`/drivers/${driverId}/status`);
    return response.data;
  }

  async updateDriverStatus(driverId: string, status: 'ON_DUTY' | 'OFF_DUTY'): Promise<void> {
    await this.client.patch(`/drivers/${driverId}/status`, { status });
  }

  async updateDriverLocation(driverId: string, location: { latitude: number; longitude: number }): Promise<void> {
    await this.client.patch(`/drivers/${driverId}/location`, location);
  }

  // Routes and Deliveries
  async getCurrentRoute(driverId: string): Promise<Route | null> {
    try {
      const response = await this.client.get(`/drivers/${driverId}/current-route`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }

  // Assistance Requests
  async respondToAssistanceRequest(requestId: string, response: 'ACCEPT' | 'ESCALATE'): Promise<void> {
    await this.client.post(`/assistance-requests/${requestId}/respond`, {
      response,
      timestamp: new Date().toISOString(),
    });
  }

  // Delivery Confirmation with Offline Support
  async confirmPickup(parcelId: string, data: {
    location: { latitude: number; longitude: number };
    timestamp: string;
    photo?: string;
  }): Promise<void> {
    const online = await this.isOnline();
    
    if (online) {
      try {
        await this.client.post(`/parcels/${parcelId}/pickup`, data);
        return;
      } catch (error) {
        console.log('Online pickup confirmation failed, storing offline');
      }
    }

    // Store offline if not online or if online request failed
    if (this.offlineStorageCallback) {
      await this.offlineStorageCallback('pickup', {
        parcelId,
        ...data,
      });
      console.log('Pickup confirmation stored offline');
    } else {
      throw new Error('Offline storage not available');
    }
  }

  async confirmDelivery(parcelId: string, data: {
    location: { latitude: number; longitude: number };
    timestamp: string;
    photo?: string;
    signature?: string;
    otp?: string;
    recipientName?: string;
  }): Promise<void> {
    const online = await this.isOnline();
    
    if (online) {
      try {
        await this.client.post(`/parcels/${parcelId}/delivery`, data);
        return;
      } catch (error) {
        console.log('Online delivery confirmation failed, storing offline');
      }
    }

    // Store offline if not online or if online request failed
    if (this.offlineStorageCallback) {
      await this.offlineStorageCallback('delivery', {
        parcelId,
        ...data,
      });
      console.log('Delivery confirmation stored offline');
    } else {
      throw new Error('Offline storage not available');
    }
  }

  // Feedback with Offline Support
  async submitFeedback(data: {
    parcelId?: string;
    roadCondition?: 'GOOD' | 'POOR';
    vehicleSuitability?: 'OK' | 'TIGHT';
    obstruction?: 'TRAFFIC' | 'NARROW_ROAD' | 'CONSTRUCTION' | 'NONE';
  }): Promise<void> {
    const online = await this.isOnline();
    
    const feedbackData = {
      ...data,
      timestamp: new Date().toISOString(),
      anonymous: true, // Ensure no driver identification
    };

    if (online) {
      try {
        await this.client.post('/feedback', feedbackData);
        return;
      } catch (error) {
        console.log('Online feedback submission failed, storing offline');
      }
    }

    // Store offline if not online or if online request failed
    if (this.offlineStorageCallback) {
      await this.offlineStorageCallback('feedback', feedbackData);
      console.log('Feedback stored offline');
    } else {
      throw new Error('Offline storage not available');
    }
  }

  // Push Token Registration
  async registerPushToken(token: string): Promise<void> {
    await this.client.post('/notifications/register-token', {
      token,
      platform: 'expo',
    });
  }
}

export const api = new ApiService();