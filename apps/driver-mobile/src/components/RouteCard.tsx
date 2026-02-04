import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

interface Parcel {
  id: string;
  trackingNumber: string;
  destination: {
    address: string;
    latitude: number;
    longitude: number;
  };
  estimatedDeliveryTime: string;
  status: string;
}

interface Route {
  id: string;
  parcels: Parcel[];
  estimatedDuration: number;
  estimatedDistance: number;
}

interface RouteCardProps {
  route: Route;
  onNavigate: () => void;
}

export function RouteCard({ route, onNavigate }: RouteCardProps) {
  const formatTime = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  const formatDistance = (meters: number) => {
    const km = meters / 1000;
    return km >= 1 ? `${km.toFixed(1)} km` : `${meters} m`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.routeInfo}>
          <Text style={styles.title}>Current Route (Read-Only)</Text>
          <Text style={styles.subtitle}>
            {route.parcels.length} stops • {formatTime(route.estimatedDuration)} • {formatDistance(route.estimatedDistance)}
          </Text>
        </View>
        <TouchableOpacity style={styles.viewButton} onPress={onNavigate}>
          <Text style={styles.viewButtonText}>View</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <View style={styles.parcelsList}>
        {route.parcels.slice(0, 3).map((parcel, index) => (
          <View key={parcel.id} style={styles.parcelItem}>
            <View style={styles.parcelNumber}>
              <Text style={styles.parcelNumberText}>{index + 1}</Text>
            </View>
            <View style={styles.parcelInfo}>
              <Text style={styles.parcelAddress} numberOfLines={1}>
                {parcel.destination.address}
              </Text>
              <Text style={styles.parcelId}>#{parcel.trackingNumber}</Text>
            </View>
            <View style={styles.parcelStatus}>
              <Ionicons 
                name={parcel.status === 'DELIVERED' ? 'checkmark-circle' : 'time'} 
                size={16} 
                color={parcel.status === 'DELIVERED' ? colors.success : colors.warning} 
              />
            </View>
          </View>
        ))}
        
        {route.parcels.length > 3 && (
          <View style={styles.moreItems}>
            <Text style={styles.moreItemsText}>
              +{route.parcels.length - 3} more stops
            </Text>
          </View>
        )}
      </View>

      <View style={styles.privacyNote}>
        <Ionicons name="information-circle" size={14} color={colors.info} />
        <Text style={styles.privacyNoteText}>
          This is your assigned route. Navigation assistance is optional and route choice remains with you.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  routeInfo: {
    flex: 1,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  viewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  viewButtonText: {
    ...typography.captionBold,
    color: colors.primary,
    marginRight: spacing.xs,
  },
  parcelsList: {
    marginBottom: spacing.md,
  },
  parcelItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  parcelNumber: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  parcelNumberText: {
    ...typography.captionBold,
    color: colors.primary,
    fontSize: 12,
  },
  parcelInfo: {
    flex: 1,
  },
  parcelAddress: {
    ...typography.caption,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  parcelId: {
    ...typography.small,
    color: colors.textTertiary,
  },
  parcelStatus: {
    marginLeft: spacing.sm,
  },
  moreItems: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  moreItemsText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontStyle: 'italic',
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  privacyNoteText: {
    ...typography.small,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    flex: 1,
    lineHeight: 16,
  },
});