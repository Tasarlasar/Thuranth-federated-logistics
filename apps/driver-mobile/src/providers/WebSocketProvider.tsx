import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthProvider';

interface AssistanceRequest {
  id: string;
  parcelId: string;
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
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [assistanceRequests, setAssistanceRequests] = useState<AssistanceRequest[]>([]);
  const { user, isAuthenticated } = useAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      initializeSocket();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [isAuthenticated, user]);

  const initializeSocket = () => {
    const newSocket = io(process.env.EXPO_PUBLIC_WS_URL || 'ws://localhost:3001', {
      auth: {
        userId: user?.id,
        userType: 'driver',
      },
      transports: ['websocket'],
      timeout: 5000,
    });

    newSocket.on('connect', () => {
      console.log('WebSocket connected');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('WebSocket disconnected');
      setIsConnected(false);
    });

    newSocket.on('assistance_request', (request: AssistanceRequest) => {
      console.log('Received assistance request:', request);
      setAssistanceRequests(prev => [...prev, request]);
    });

    newSocket.on('request_cancelled', (requestId: string) => {
      console.log('Request cancelled:', requestId);
      setAssistanceRequests(prev => prev.filter(req => req.id !== requestId));
    });

    newSocket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      setIsConnected(false);
    });

    setSocket(newSocket);
  };

  const disconnectSocket = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
    }
    setIsConnected(false);
    setAssistanceRequests([]);
  };

  const sendResponse = (requestId: string, response: 'ACCEPT' | 'ESCALATE') => {
    if (socket && isConnected) {
      socket.emit('assistance_response', {
        requestId,
        response,
        driverId: user?.id,
        timestamp: new Date().toISOString(),
      });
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