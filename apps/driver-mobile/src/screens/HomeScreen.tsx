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
import { Ionicons } from '@expo/vector-icons';
import { StatusCard } from '../components/StatusCard';
import { RouteCard } from '../components/RouteCard';
import { ConsolidationRequest } from '../components/ConsolidationRequest';
import { LocationTracker } from '../components/LocationTracker';
import { SyncStatusCard } from '../components/SyncStatusCard';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { api } from '../services/api';
import { colors, spacing, typography, borderRadius } from '../theme';

export function HomeScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const [driverStatus, setDriverStatus] = useState<any>(null);
  const [currentRoute, setCurrentRoute] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(true);
  
  const { user } = useAuth();
  const { location, startTracking, stopTracking, isTracking } = useLocation();

  // Fetch driver status
  const fetchDriverStatus = async () => {
    if (!user?.id) return;
    
    try {
      const response = await api.get(`/driver/${user.id}/status`);
      if (response.success) {
        setDriverStatus(response.data);
      }
    } catch (error) {
      console.error('Error fetching driver status:', error);
    }
  };

  // Fetch driver notifications
  const fetchNotifications = async () => {
    if (!user?.id) return;
    
    try {
      const response = await api.get(`/v1/notifications?driverId=${user.id}`);
      if (response.success) {
        setNotifications(response.notifications || []);
      }
    } catch (error) {
      console.error('Error fetching notifications:', error);
    }
  };

  // Fetch current route (if on duty)
  const fetchCurrentRoute = async () => {
    if (!user?.id || !driverStatus?.isOnDuty) return;
    
    try {
      // Mock current route for now - can be enhanced later
      setCurrentRoute(null);
    } catch (error) {
      console.error('Error fetching current route:', error);
    }
  };

  // Initial data load
  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true);
      await Promise.all([
        fetchDriverStatus(),
        fetchNotifications(),
      ]);
      setIsLoading(false);
    };

    if (user?.id) {
      loadData();
    }
  }, [user?.id]);

  // Fetch route when status changes
  useEffect(() => {
    if (driverStatus?.isOnDuty) {
      fetchCurrentRoute();
    }
  }, [driverStatus?.isOnDuty]);

  // Auto-refresh notifications every 15 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      if (user?.id && !refreshing) {
        fetchNotifications();
      }
    }, 15000);

    return () => clearInterval(interval);
  }, [user?.id, refreshing]);

  // Handle location tracking based on duty status
  useEffect(() => {
    if (driverStatus?.isOnDuty && !isTracking) {
      startTracking();
    } else if (!driverStatus?.isOnDuty && isTracking) {
      stopTracking();
    }
  }, [driverStatus?.isOnDuty, isTracking, startTracking, stopTracking]);

  const handleStatusToggle = async () => {
    if (!user?.id) return;
    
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
          onPress: async () => {
            try {
              const response = await api.post(`/driver/${user.id}/status`, { status: newStatus });
              if (response.success) {
                setDriverStatus(response.data);
              }
            } catch (error) {
              console.error('Error updating status:', error);
              Alert.alert('Error', 'Failed to update status. Please try again.');
            }
          },
        },
      ]
    );
  };

  const handleAssistanceResponse = async (requestId: string, response: 'ACCEPT' | 'ESCALATE') => {
    try {
      const apiResponse = await api.post(`/v1/notifications/${requestId}/accept`, {
        response,
        driverId: user?.id,
      });
      
      if (apiResponse.success) {
        // Remove the notification from local state
        setNotifications(prev => prev.filter(n => n.id !== requestId));
        
        if (response === 'ACCEPT') {
          Alert.alert('Success', 'Pickup request accepted! You can now proceed to collect the parcel.');
        } else {
          Alert.alert('Escalated', 'Request has been escalated to dispatcher for review.');
        }
        
        // Refresh data
        await fetchNotifications();
        await fetchDriverStatus();
      }
    } catch (error) {
      console.error('Error responding to assistance request:', error);
      Alert.alert('Error', 'Failed to respond to request. Please try again.');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([
      fetchDriverStatus(),
      fetchNotifications(),
      fetchCurrentRoute(),
    ]);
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
          <Text style={styles.greeting}>Hello, {user?.firstName || user?.name || 'Driver'}!</Text>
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
        isLoading={false}
        location={location}
        parcelsCount={currentRoute?.parcels?.length || 0}
      />

      {/* Assistance Requests */}
      {notifications.map((notification) => (
        <ConsolidationRequest
          key={notification.id}
          request={{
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
          }}
          onRespond={handleAssistanceResponse}
          isLoading={false}
        />
      ))}

      {/* No notifications message */}
      {notifications.length === 0 && driverStatus?.isOnDuty && (
        <View style={styles.noNotificationsContainer}>
          <Ionicons name="notifications-off" size={48} color={colors.textTertiary} />
          <Text style={styles.noNotificationsTitle}>No assistance requests</Text>
          <Text style={styles.noNotificationsText}>
            You'll be notified when there are parcels that need your help for delivery.
          </Text>
        </View>
      )}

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
  noNotificationsContainer: {
    alignItems: 'center',
    padding: spacing.xl,
    margin: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
  },
  noNotificationsTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  noNotificationsText: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
});