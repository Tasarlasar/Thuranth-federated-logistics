import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Alert,
  TouchableOpacity,
} from 'react-native';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ionicons } from '@expo/vector-icons';
import { StatusCard } from '../components/StatusCard';
import { RouteCard } from '../components/RouteCard';
import { ConsolidationRequest } from '../components/ConsolidationRequest';
import { LocationTracker } from '../components/LocationTracker';
import { SyncStatusCard } from '../components/SyncStatusCard';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { useWebSocket } from '../hooks/useWebSocket';
import { api } from '../services/api';
import { colors, spacing, typography } from '../theme';

export function HomeScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const { user } = useAuth();
  const { location, startTracking, stopTracking, isTracking } = useLocation();
  const { isConnected, assistanceRequests } = useWebSocket();
  const queryClient = useQueryClient();

  const { data: driverStatus, isLoading } = useQuery({
    queryKey: ['driver-status', user?.id],
    queryFn: () => api.getDriverStatus(user?.id || ''),
    enabled: !!user?.id,
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  const { data: currentRoute } = useQuery({
    queryKey: ['current-route', user?.id],
    queryFn: () => api.getCurrentRoute(user?.id || ''),
    enabled: !!user?.id && driverStatus?.isOnDuty,
    refetchInterval: 15000, // Refresh every 15 seconds when on duty
  });

  const updateStatusMutation = useMutation({
    mutationFn: (status: 'ON_DUTY' | 'OFF_DUTY') => 
      api.updateDriverStatus(user?.id || '', status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['driver-status'] });
    },
  });

  const respondToAssistanceMutation = useMutation({
    mutationFn: ({ requestId, response }: { requestId: string; response: 'ACCEPT' | 'ESCALATE' }) =>
      api.respondToAssistanceRequest(requestId, response),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['current-route'] });
    },
  });

  useEffect(() => {
    if (driverStatus?.isOnDuty && !isTracking) {
      startTracking();
    } else if (!driverStatus?.isOnDuty && isTracking) {
      stopTracking();
    }
  }, [driverStatus?.isOnDuty, isTracking, startTracking, stopTracking]);

  const handleStatusToggle = () => {
    const newStatus = driverStatus?.isOnDuty ? 'OFF_DUTY' : 'ON_DUTY';
    
    if (newStatus === 'OFF_DUTY' && currentRoute?.parcels?.length > 0) {
      Alert.alert(
        'Active Deliveries',
        'You have active deliveries. Please complete them before going off duty.',
        [{ text: 'OK' }]
      );
      return;
    }

    Alert.alert(
      'Change Status',
      `Are you sure you want to go ${newStatus === 'ON_DUTY' ? 'on' : 'off'} duty?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          onPress: () => updateStatusMutation.mutate(newStatus),
        },
      ]
    );
  };

  const handleAssistanceResponse = (requestId: string, response: 'ACCEPT' | 'ESCALATE') => {
    respondToAssistanceMutation.mutate({ requestId, response });
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Hello, {user?.firstName}!</Text>
          <Text style={styles.subtitle}>
            {driverStatus?.isOnDuty ? 'You are on duty' : 'You are off duty'}
          </Text>
        </View>
        <View style={styles.connectionStatus}>
          <Ionicons
            name={isConnected ? 'wifi' : 'wifi-outline'}
            size={20}
            color={isConnected ? colors.success : colors.error}
          />
          <Text style={[
            styles.connectionText,
            { color: isConnected ? colors.success : colors.error }
          ]}>
            {isConnected ? 'Connected' : 'Offline'}
          </Text>
        </View>
      </View>

      {/* Status Card */}
      <StatusCard
        isOnDuty={driverStatus?.isOnDuty || false}
        onToggle={handleStatusToggle}
        isLoading={updateStatusMutation.isLoading}
        location={location}
        parcelsCount={currentRoute?.parcels?.length || 0}
      />

      {/* Assistance Requests */}
      {assistanceRequests.map((request) => (
        <ConsolidationRequest
          key={request.id}
          request={request}
          onRespond={handleAssistanceResponse}
          isLoading={respondToAssistanceMutation.isLoading}
        />
      ))}

      {/* Current Route */}
      {driverStatus?.isOnDuty && currentRoute && (
        <RouteCard
          route={currentRoute}
          onNavigate={() => {
            // Navigate to route details screen
          }}
        />
      )}

      {/* Location Tracker */}
      <LocationTracker
        isTracking={isTracking}
        location={location}
        isOnDuty={driverStatus?.isOnDuty || false}
      />

      {/* Sync Status */}
      <SyncStatusCard />

      {/* Quick Actions */}
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              // Navigate to scan screen
            }}
          >
            <Ionicons name="scan" size={24} color={colors.primary} />
            <Text style={styles.actionButtonText}>Scan Parcel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              // Navigate to delivery history
            }}
          >
            <Ionicons name="list" size={24} color={colors.primary} />
            <Text style={styles.actionButtonText}>Delivery History</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionButton}
            onPress={() => {
              // Navigate to support
            }}
          >
            <Ionicons name="help-circle" size={24} color={colors.primary} />
            <Text style={styles.actionButtonText}>Support</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
  },
  loadingText: {
    ...typography.body,
    color: colors.textSecondary,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: spacing.lg,
    paddingTop: spacing.xl,
  },
  greeting: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  connectionText: {
    ...typography.caption,
    marginLeft: spacing.xs,
  },
  quickActions: {
    padding: spacing.lg,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  actionButton: {
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: 12,
    minWidth: 80,
    shadowColor: colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  actionButtonText: {
    ...typography.caption,
    color: colors.textPrimary,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
});