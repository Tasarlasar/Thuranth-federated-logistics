import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/providers/AuthProvider';
import { LocationProvider } from './src/providers/LocationProvider';
import { WebSocketProvider } from './src/providers/WebSocketProvider';
import { NotificationProvider } from './src/providers/NotificationProvider';
import { SyncProvider, useSync } from './src/providers/SyncProvider';
import { AppNavigator } from './src/navigation/AppNavigator';
import { api } from './src/services/api';
import { colors } from './src/theme';

// Create a client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      staleTime: 5 * 60 * 1000, // 5 minutes
      cacheTime: 10 * 60 * 1000, // 10 minutes
    },
  },
});

function AppContent() {
  const { storeOfflineRecord } = useSync();

  useEffect(() => {
    // Connect API service to offline storage
    api.setOfflineStorageCallback(storeOfflineRecord);
  }, [storeOfflineRecord]);

  return (
    <AuthProvider>
      <LocationProvider>
        <WebSocketProvider>
          <NotificationProvider>
            <NavigationContainer>
              <AppNavigator />
              <StatusBar style="dark" backgroundColor={colors.background} />
            </NavigationContainer>
          </NotificationProvider>
        </WebSocketProvider>
      </LocationProvider>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <SyncProvider>
            <AppContent />
          </SyncProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}