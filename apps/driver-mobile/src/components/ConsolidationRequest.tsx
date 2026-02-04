import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

interface ConsolidationRequest {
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

interface ConsolidationRequestProps {
  request: ConsolidationRequest;
  onRespond: (requestId: string, response: 'ACCEPT' | 'DECLINE') => void;
  isLoading: boolean;
}

import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

type ConsolidationRequestNavigationProp = StackNavigationProp<RootStackParamList>;

interface ConsolidationRequest {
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

interface ConsolidationRequestProps {
  request: ConsolidationRequest;
  onRespond: (requestId: string, response: 'ACCEPT' | 'ESCALATE') => void;
  isLoading: boolean;
}

export function ConsolidationRequest({ request, onRespond, isLoading }: ConsolidationRequestProps) {
  const navigation = useNavigation<ConsolidationRequestNavigationProp>();

  const handlePress = () => {
    navigation.navigate('AssistanceRequest', {
      requestId: request.id,
    });
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <TouchableOpacity 
      style={styles.container} 
      onPress={handlePress}
      disabled={isLoading}
      activeOpacity={0.7}
    >
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="help-circle" size={20} color={colors.warning} />
          <Text style={styles.title}>Assistance Request</Text>
          <View style={styles.verificationBadge}>
            <Ionicons name="shield-checkmark" size={12} color={colors.success} />
            <Text style={styles.verificationText}>Verified</Text>
          </View>
        </View>
        <Text style={styles.timestamp}>
          {formatTime(request.createdAt)}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.parcelInfo}>
          <Text style={styles.parcelLabel}>Parcel ID:</Text>
          <Text style={styles.parcelId}>{request.parcelId}</Text>
        </View>

        <View style={styles.carrierInfo}>
          <Text style={styles.carrierLabel}>Delivering on behalf of:</Text>
          <Text style={styles.carrierName}>{request.carrierName}</Text>
        </View>

        <View style={styles.destinationInfo}>
          <Ionicons name="location" size={16} color={colors.textSecondary} />
          <Text style={styles.destinationAddress} numberOfLines={2}>
            {request.destination.address}
          </Text>
        </View>

        <View style={styles.impactPreview}>
          <Text style={styles.impactTitle}>Estimated Impact:</Text>
          <View style={styles.impactDetails}>
            <View style={styles.impactItem}>
              <Ionicons name="time" size={14} color={colors.textSecondary} />
              <Text style={styles.impactText}>
                +{request.estimatedImpact.additionalMinutes} min
              </Text>
            </View>
            <View style={styles.impactItem}>
              <Ionicons name="car" size={14} color={colors.textSecondary} />
              <Text style={styles.impactText}>
                +{request.estimatedImpact.additionalKilometers} km
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.tapHint}>
        <Text style={styles.tapHintText}>Tap to view details and respond</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </View>
    </TouchableOpacity>
  );
}
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="help-circle" size={20} color={colors.warning} />
          <Text style={styles.title}>Assistance Request</Text>
          <View style={styles.verificationBadge}>
            <Ionicons name="shield-checkmark" size={12} color={colors.success} />
            <Text style={styles.verificationText}>Verified</Text>
          </View>
        </View>
        <Text style={styles.timestamp}>
          {new Date(request.createdAt).toLocaleTimeString()}
        </Text>
      </View>

      <View style={styles.content}>
        <View style={styles.parcelInfo}>
          <Text style={styles.parcelLabel}>Parcel ID:</Text>
          <Text style={styles.parcelId}>{request.parcelId}</Text>
        </View>

        <View style={styles.carrierInfo}>
          <Text style={styles.carrierLabel}>Delivering on behalf of:</Text>
          <Text style={styles.carrierName}>{request.carrierName}</Text>
        </View>

        <View style={styles.destinationInfo}>
          <Ionicons name="location" size={16} color={colors.textSecondary} />
          <Text style={styles.destinationAddress} numberOfLines={2}>
            {request.destination.address}
          </Text>
        </View>

        <View style={styles.impactPreview}>
          <Text style={styles.impactTitle}>Estimated Impact:</Text>
          <View style={styles.impactDetails}>
            <View style={styles.impactItem}>
              <Ionicons name="time" size={14} color={colors.textSecondary} />
              <Text style={styles.impactText}>
                +{request.estimatedImpact.additionalMinutes} minutes
              </Text>
            </View>
            <View style={styles.impactItem}>
              <Ionicons name="car" size={14} color={colors.textSecondary} />
              <Text style={styles.impactText}>
                +{request.estimatedImpact.additionalKilometers} km
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.tapHint}>
        <Text style={styles.tapHintText}>Tap to view details and respond</Text>
        <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    borderRadius: borderRadius.lg,
    padding: spacing.lg,
    borderLeftWidth: 4,
    borderLeftColor: colors.warning,
    ...shadows.md,
  },
  header: {
    marginBottom: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  title: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  verificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '20',
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    borderRadius: borderRadius.sm,
  },
  verificationText: {
    ...typography.small,
    color: colors.success,
    marginLeft: 2,
  },
  timestamp: {
    ...typography.small,
    color: colors.textTertiary,
  },
  content: {
    marginBottom: spacing.md,
  },
  parcelInfo: {
    flexDirection: 'row',
    marginBottom: spacing.sm,
  },
  parcelLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    width: 80,
  },
  parcelId: {
    ...typography.captionBold,
    color: colors.textPrimary,
    flex: 1,
  },
  carrierInfo: {
    marginBottom: spacing.sm,
  },
  carrierLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  carrierName: {
    ...typography.bodyBold,
    color: colors.primary,
  },
  destinationInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  destinationAddress: {
    ...typography.caption,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  impactPreview: {
    backgroundColor: colors.surfaceSecondary,
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
  },
  impactTitle: {
    ...typography.captionBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  impactDetails: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  impactItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  impactText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
  tapHint: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  tapHintText: {
    ...typography.caption,
    color: colors.textTertiary,
    marginRight: spacing.xs,
  },
});