import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSync } from '../providers/SyncProvider';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

export function SyncStatusCard() {
  const { syncStatus, forceSync } = useSync();

  const getStatusColor = () => {
    if (!syncStatus.isOnline) return colors.error;
    if (syncStatus.isSyncing) return colors.warning;
    if (syncStatus.pendingRecords > 0) return colors.warning;
    return colors.success;
  };

  const getStatusText = () => {
    if (!syncStatus.isOnline) return 'Offline';
    if (syncStatus.isSyncing) return 'Syncing...';
    if (syncStatus.pendingRecords > 0) return `${syncStatus.pendingRecords} pending`;
    return 'All synced';
  };

  const getStatusIcon = () => {
    if (!syncStatus.isOnline) return 'cloud-offline';
    if (syncStatus.isSyncing) return 'sync';
    if (syncStatus.pendingRecords > 0) return 'cloud-upload';
    return 'cloud-done';
  };

  const formatLastSync = () => {
    if (!syncStatus.lastSyncTime) return 'Never';
    const now = new Date();
    const diff = now.getTime() - syncStatus.lastSyncTime.getTime();
    const minutes = Math.floor(diff / 60000);
    
    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    return `${hours}h ago`;
  };

  const handleForceSync = async () => {
    if (syncStatus.isOnline && !syncStatus.isSyncing) {
      try {
        await forceSync();
      } catch (error) {
        console.error('Force sync failed:', error);
      }
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.statusIndicator}>
          <Ionicons 
            name={getStatusIcon()} 
            size={20} 
            color={getStatusColor()} 
          />
          <Text style={[styles.statusText, { color: getStatusColor() }]}>
            {getStatusText()}
          </Text>
        </View>
        
        {syncStatus.isOnline && !syncStatus.isSyncing && syncStatus.pendingRecords > 0 && (
          <TouchableOpacity
            style={styles.syncButton}
            onPress={handleForceSync}
          >
            <Ionicons name="refresh" size={16} color={colors.primary} />
            <Text style={styles.syncButtonText}>Sync</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Connection:</Text>
          <Text style={styles.detailValue}>
            {syncStatus.isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
        
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Last Sync:</Text>
          <Text style={styles.detailValue}>
            {formatLastSync()}
          </Text>
        </View>
        
        {syncStatus.pendingRecords > 0 && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Pending:</Text>
            <Text style={styles.detailValue}>
              {syncStatus.pendingRecords} records
            </Text>
          </View>
        )}
        
        {syncStatus.failedRecords > 0 && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Failed:</Text>
            <Text style={[styles.detailValue, { color: colors.error }]}>
              {syncStatus.failedRecords} records
            </Text>
          </View>
        )}
      </View>

      {!syncStatus.isOnline && (
        <View style={styles.offlineNotice}>
          <Ionicons name="information-circle" size={14} color={colors.warning} />
          <Text style={styles.offlineNoticeText}>
            Data will be synced automatically when connection is restored
          </Text>
        </View>
      )}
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
    ...shadows.sm,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusText: {
    ...typography.bodyBold,
    marginLeft: spacing.sm,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    backgroundColor: colors.primaryLight + '20',
    borderRadius: borderRadius.sm,
  },
  syncButtonText: {
    ...typography.captionBold,
    color: colors.primary,
    marginLeft: spacing.xs,
  },
  details: {
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
    paddingTop: spacing.md,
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
  offlineNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.warning + '20',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    marginTop: spacing.md,
  },
  offlineNoticeText: {
    ...typography.small,
    color: colors.warning,
    marginLeft: spacing.xs,
    flex: 1,
    lineHeight: 16,
  },
});