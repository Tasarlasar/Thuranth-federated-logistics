import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../theme';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
}

interface LocationTrackerProps {
  isTracking: boolean;
  location: LocationData | null;
  isOnDuty: boolean;
}

export function LocationTracker({ isTracking, location, isOnDuty }: LocationTrackerProps) {
  if (!isOnDuty) {
    return null;
  }

  const formatAccuracy = (accuracy: number | null) => {
    if (!accuracy) return 'Unknown';
    return accuracy < 100 ? 'High' : accuracy < 500 ? 'Medium' : 'Low';
  };

  const formatLastUpdate = (timestamp: number) => {
    const now = Date.now();
    const diff = now - timestamp;
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons 
          name={isTracking ? 'location' : 'location-outline'} 
          size={20} 
          color={isTracking ? colors.success : colors.warning} 
        />
        <Text style={styles.title}>Location Tracking</Text>
        <View style={[
          styles.statusIndicator,
          { backgroundColor: isTracking ? colors.success : colors.warning }
        ]}>
          <Text style={styles.statusText}>
            {isTracking ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Privacy Mode:</Text>
          <Text style={styles.detailValue}>Coarse GPS (30s intervals)</Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Accuracy:</Text>
          <Text style={styles.detailValue}>
            {location ? formatAccuracy(location.accuracy) : 'N/A'}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Last Update:</Text>
          <Text style={styles.detailValue}>
            {location ? formatLastUpdate(location.timestamp) : 'Never'}
          </Text>
        </View>
      </View>

      <View style={styles.privacyNote}>
        <Ionicons name="shield-checkmark" size={14} color={colors.info} />
        <Text style={styles.privacyNoteText}>
          Location data is used only for delivery confirmation and operational safety. 
          Battery-optimized with adjustable frequency.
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
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  statusIndicator: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  statusText: {
    ...typography.small,
    color: colors.textInverse,
    fontWeight: '600',
  },
  details: {
    marginBottom: spacing.md,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  detailLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  detailValue: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: '500',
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