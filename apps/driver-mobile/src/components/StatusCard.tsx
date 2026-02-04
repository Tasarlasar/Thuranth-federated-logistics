import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, shadows } from '../theme';

interface StatusCardProps {
  isOnDuty: boolean;
  onToggle: () => void;
  isLoading: boolean;
  location?: {
    latitude: number;
    longitude: number;
  } | null;
  parcelsCount: number;
}

export function StatusCard({
  isOnDuty,
  onToggle,
  isLoading,
  location,
  parcelsCount,
}: StatusCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.statusInfo}>
          <View style={[
            styles.statusIndicator,
            { backgroundColor: isOnDuty ? colors.success : colors.error }
          ]} />
          <Text style={styles.statusText}>
            {isOnDuty ? 'On Duty' : 'Off Duty'}
          </Text>
        </View>
        <TouchableOpacity
          style={[
            styles.toggleButton,
            { backgroundColor: isOnDuty ? colors.error : colors.success }
          ]}
          onPress={onToggle}
          disabled={isLoading}
          testID="toggle-button"
        >
          {isLoading ? (
            <ActivityIndicator color={colors.textInverse} size="small" />
          ) : (
            <>
              <Ionicons
                name={isOnDuty ? 'pause' : 'play'}
                size={16}
                color={colors.textInverse}
              />
              <Text style={styles.toggleButtonText}>
                {isOnDuty ? 'Go Off Duty' : 'Go On Duty'}
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {isOnDuty && (
        <View style={styles.details}>
          <View style={styles.detailItem}>
            <Ionicons name="location" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>
              {location ? 'Location tracking active (coarse GPS for privacy)' : 'Getting location...'}
            </Text>
          </View>
          
          <View style={styles.detailItem}>
            <Ionicons name="cube" size={16} color={colors.textSecondary} />
            <Text style={styles.detailText}>
              {parcelsCount} assigned stops (read-only)
            </Text>
          </View>

          <View style={styles.privacyNote}>
            <Ionicons name="shield-checkmark" size={14} color={colors.info} />
            <Text style={styles.privacyNoteText}>
              Your route choices are never monitored or evaluated
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    borderRadius: 12,
    padding: spacing.lg,
    ...shadows.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  statusInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
  },
  statusText: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  toggleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: 8,
    minWidth: 100,
    justifyContent: 'center',
  },
  toggleButtonText: {
    ...typography.captionBold,
    color: colors.textInverse,
    marginLeft: spacing.xs,
  },
  details: {
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  detailText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  privacyNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.sm,
    borderRadius: 6,
    marginTop: spacing.sm,
  },
  privacyNoteText: {
    ...typography.small,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
    flex: 1,
  },
});