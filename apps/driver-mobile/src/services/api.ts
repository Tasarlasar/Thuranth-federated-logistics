import axios, { AxiosInstance, AxiosResponse } from 'axios';
import * as SecureStore from 'expo-secure-store';
import NetInfo from '@react-native-community/netinfo';

interface LoginResponse {
  success: boolean;
  driver: {
    id: string;
    firstName: string;
    lastName: string;
    name: string;
    email: string;
    phone: string;
    vehicleId: string;
    isInternal: boolean;
    trustScore: number;
    currentLocation: {
      lat: number;
      lng: number;
      address: string;
    };
  };
  token: string;
}

interface DriverStatus {
  isOnDuty: boolean;
  currentStatus: string;
  currentLocation?: {
    lat: number;
    lng: number;
    address: string;
  };
  currentLoad?: {
    weight: number;
    volume: number;
  };
  capacity?: {
    weight: number;
    volume: number;
  };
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
      baseURL: process.env.EXPO_PUBLIC_API_URL || 'http://localhost:19006/api',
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

  // Generic GET method
  async get(url: string): Promise<any> {
    const response = await this.client.get(url);
    return response.data;
  }

  // Generic POST method
  async post(url: string, data?: any): Promise<any> {
    const response = await this.client.post(url, data);
    return response.data;
  }

  private async isOnline(): Promise<boolean> {
    const netInfo = await NetInfo.fetch();
    return netInfo.isConnected === true;
  }

  // Authentication
  async login(email: string, password: string): Promise<LoginResponse> {
    const response: AxiosResponse<LoginResponse> = await this.client.post('/driver/login', {
      email,
      password,
    });
    return response.data;
  }

  async getCurrentUser(driverId: string) {
    const response = await this.client.get(`/driver/profile/${driverId}`);
    return response.data;
  }

  // Driver Status
  async getDriverStatus(driverId: string): Promise<DriverStatus> {
    const response = await this.client.get(`/driver/${driverId}/status`);
    return response.data.status;
  }

  async updateDriverStatus(driverId: string, status: 'ON_DUTY' | 'OFF_DUTY'): Promise<void> {
    await this.client.post(`/driver/${driverId}/status`, { status });
  }

  async updateDriverLocation(driverId: string, location: { latitude: number; longitude: number }): Promise<void> {
    // This would be implemented when location tracking is needed
    console.log('Location update:', { driverId, location });
  }

  // Routes and Deliveries
  async getCurrentRoute(driverId: string): Promise<Route | null> {
    try {
      // For now, return null as route management is not fully implemented
      return null;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }

  // Notifications and Assistance Requests
  async getNotifications(driverId: string) {
    const response = await this.client.get(`/v1/notifications?driverId=${driverId}`);
    return response.data;
  }

  async respondToAssistanceRequest(requestId: string, response: 'ACCEPT' | 'ESCALATE', driverId?: string): Promise<any> {
    const requestBody = {
      response,
      driverId: driverId || 'driver-001' // fallback for testing
    };
    
    const apiResponse = await this.client.post(`/v1/notifications/${requestId}/accept`, requestBody);
    return apiResponse.data;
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