import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './AuthProvider';
import { api } from '../services/api';

interface AssistanceRequest {
  id: string;
  parcelId: string;
  trackingNumber: string;
  destination: {
    address: string;
    latitude: number;
    longitude: number;
  };
  carrierName: string;
  estimatedImpact: {
    additionalMinutes: number;
    additionalKilometers: number;
  };
  dispatcherContact: {
    name: string;
    phone: string;
  };
  blockchainVerificationId: string;
  createdAt: string;
  mlScore?: {
    confidence: number;
    factors: {
      distance: number;
      capacity: number;
      trustScore: number;
      zoneFamiliarity: number;
      slaFeasibility: number;
    };
  };
}

interface WebSocketContextType {
  isConnected: boolean;
  assistanceRequests: AssistanceRequest[];
  sendResponse: (requestId: string, response: 'ACCEPT' | 'ESCALATE') => void;
  markRequestHandled: (requestId: string) => void;
}

const WebSocketContext = createContext<WebSocketContextType | undefined>(undefined);

interface WebSocketProviderProps {
  children: ReactNode;
}

export function WebSocketProvider({ children }: WebSocketProviderProps) {
  const [isConnected, setIsConnected] = useState(true); // Assume connected for polling
  const [assistanceRequests, setAssistanceRequests] = useState<AssistanceRequest[]>([]);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      startPolling();
    } else {
      stopPolling();
    }

    return () => {
      stopPolling();
    };
  }, [isAuthenticated, user]);

  let pollingInterval: NodeJS.Timeout | null = null;

  const startPolling = () => {
    // Initial fetch
    fetchNotifications();
    
    // Set up polling every 15 seconds
    pollingInterval = setInterval(() => {
      fetchNotifications();
    }, 15000);
  };

  const stopPolling = () => {
    if (pollingInterval) {
      clearInterval(pollingInterval);
      pollingInterval = null;
    }
    setAssistanceRequests([]);
  };

  const fetchNotifications = async () => {
    if (!user?.id) return;
    
    try {
      const response = await api.get(`/v1/notifications?driverId=${user.id}`);
      if (response.success && response.notifications) {
        // Transform server notifications to match our interface
        const transformedRequests = response.notifications.map((notification: any) => ({
          id: notification.id,
          parcelId: notification.parcelId,
          trackingNumber: notification.trackingNumber,
          destination: {
            address: notification.destination?.address || 'Address not available',
            latitude: notification.destination?.latitude || 0,
            longitude: notification.destination?.longitude || 0,
          },
          carrierName: notification.carrierName || 'External Partner',
          estimatedImpact: {
            additionalMinutes: notification.estimatedImpact?.additionalMinutes || 0,
            additionalKilometers: notification.estimatedImpact?.additionalKilometers || 0,
          },
          dispatcherContact: {
            name: notification.dispatcherContact?.name || 'Dispatcher',
            phone: notification.dispatcherContact?.phone || '+91-XXXX-XXXX',
          },
          blockchainVerificationId: notification.blockchainVerificationId || '',
          createdAt: notification.createdAt,
          mlScore: notification.mlScore,
        }));
        
        setAssistanceRequests(transformedRequests);
        setIsConnected(true);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setIsConnected(false);
    }
  };

  const sendResponse = async (requestId: string, response: 'ACCEPT' | 'ESCALATE') => {
    try {
      console.log(`Responding to notification ${requestId} with ${response}`);
      
      const apiResponse = await api.post(`/v1/notifications/${requestId}/accept`, {
        response,
        driverId: user?.id,
      });
      
      console.log('API Response:', apiResponse);
      
      if (apiResponse.success) {
        // Remove the notification from local state
        setAssistanceRequests(prev => prev.filter(req => req.id !== requestId));
        
        // Refresh notifications to get updated state
        setTimeout(() => {
          fetchNotifications();
        }, 1000);
      } else {
        throw new Error(apiResponse.error || 'Failed to process response');
      }
    } catch (error) {
      console.error('Error responding to notification:', error);
      throw error;
    }
  };

  const markRequestHandled = (requestId: string) => {
    setAssistanceRequests(prev => prev.filter(req => req.id !== requestId));
  };

  const value: WebSocketContextType = {
    isConnected,
    assistanceRequests,
    sendResponse,
    markRequestHandled,
  };

  return (
    <WebSocketContext.Provider value={value}>
      {children}
    </WebSocketContext.Provider>
  );
}

export function useWebSocket() {
  const context = useContext(WebSocketContext);
  if (context === undefined) {
    throw new Error('useWebSocket must be used within a WebSocketProvider');
  }
  return context;
}