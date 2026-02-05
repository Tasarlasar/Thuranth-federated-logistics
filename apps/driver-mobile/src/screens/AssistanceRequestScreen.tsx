import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useWebSocket } from '../providers/WebSocketProvider';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

type AssistanceRequestScreenRouteProp = RouteProp<RootStackParamList, 'AssistanceRequest'>;
type AssistanceRequestScreenNavigationProp = StackNavigationProp<RootStackParamList, 'AssistanceRequest'>;

export function AssistanceRequestScreen() {
  const navigation = useNavigation<AssistanceRequestScreenNavigationProp>();
  const route = useRoute<AssistanceRequestScreenRouteProp>();
  const { assistanceRequests, sendResponse, markRequestHandled } = useWebSocket();
  const [isProcessing, setIsProcessing] = useState(false);

  const requestId = route.params.requestId;
  const request = assistanceRequests.find(req => req.id === requestId);

  useEffect(() => {
    if (!request) {
      // Request not found, go back
      navigation.goBack();
    }
  }, [request, navigation]);

  if (!request) {
    return null;
  }

  const handleAccept = () => {
    if (isProcessing) return; // Prevent double-clicking
    
    Alert.alert(
      'Accept Assistance Request',
      `Accept delivery assistance for parcel ${request.parcelId}?\n\nEstimated impact:\n• +${request.estimatedImpact.additionalMinutes} minutes\n• +${request.estimatedImpact.additionalKilometers} km\n\nYou will be able to choose your own route.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            if (isProcessing) return; // Double-check to prevent race conditions
            
            setIsProcessing(true);
            try {
              await sendResponse(request.id, 'ACCEPT');
              markRequestHandled(request.id);
              
              // Navigate to navigation assistant
              navigation.replace('NavigationAssistant', {
                requestId: request.id,
                destination: request.destination,
              });
            } catch (error) {
              console.error('Failed to accept request:', error);
              const errorMessage = error instanceof Error ? error.message : 'Failed to accept request. Please try again.';
              Alert.alert('Error', errorMessage);
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  const handleEscalate = () => {
    if (isProcessing) return; // Prevent double-clicking
    
    Alert.alert(
      'Contact Dispatcher',
      `Contact ${request.dispatcherContact.name} about this assistance request?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Call Dispatcher',
          onPress: async () => {
            if (isProcessing) return; // Double-check to prevent race conditions
            
            setIsProcessing(true);
            try {
              const phoneUrl = `tel:${request.dispatcherContact.phone}`;
              const canOpen = await Linking.canOpenURL(phoneUrl);
              
              if (canOpen) {
                await Linking.openURL(phoneUrl);
                await sendResponse(request.id, 'ESCALATE');
                markRequestHandled(request.id);
                navigation.goBack();
              } else {
                Alert.alert('Error', 'Unable to make phone call');
              }
            } catch (error) {
              console.error('Failed to escalate request:', error);
              const errorMessage = error instanceof Error ? error.message : 'Failed to contact dispatcher';
              Alert.alert('Error', errorMessage);
            } finally {
              setIsProcessing(false);
            }
          },
        },
      ]
    );
  };

  const formatTime = (timestamp: string) => {
    return new Date(timestamp).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Ionicons name="help-circle" size={24} color={colors.warning} />
          <Text style={styles.title}>Assistance Request</Text>
          <View style={styles.verificationBadge}>
            <Ionicons name="shield-checkmark" size={14} color={colors.success} />
            <Text style={styles.verificationText}>Verified</Text>
          </View>
        </View>
        <Text style={styles.timestamp}>
          Received at {formatTime(request.createdAt)}
        </Text>
      </View>

      <View style={styles.content}>
        {/* Parcel Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Parcel Details</Text>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Parcel ID:</Text>
            <Text style={styles.infoValue}>{request.parcelId}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Blockchain ID:</Text>
            <Text style={styles.infoValueSmall}>{request.blockchainVerificationId}</Text>
          </View>
        </View>

        {/* Carrier Information */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Delivery Information</Text>
          <View style={styles.carrierInfo}>
            <Text style={styles.carrierLabel}>Delivering on behalf of:</Text>
            <Text style={styles.carrierName}>{request.carrierName}</Text>
          </View>
        </View>

        {/* Destination */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Destination</Text>
          <View style={styles.destinationInfo}>
            <Ionicons name="location" size={20} color={colors.primary} />
            <Text style={styles.destinationAddress}>
              {request.destination.address}
            </Text>
          </View>
        </View>

        {/* Impact Preview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Estimated Impact</Text>
          <View style={styles.impactContainer}>
            <View style={styles.impactItem}>
              <Ionicons name="time" size={18} color={colors.warning} />
              <Text style={styles.impactLabel}>Additional Time</Text>
              <Text style={styles.impactValue}>+{request.estimatedImpact.additionalMinutes} min</Text>
            </View>
            <View style={styles.impactItem}>
              <Ionicons name="car" size={18} color={colors.info} />
              <Text style={styles.impactLabel}>Additional Distance</Text>
              <Text style={styles.impactValue}>+{request.estimatedImpact.additionalKilometers} km</Text>
            </View>
          </View>
        </View>

        {/* Dispatcher Contact */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Dispatcher Contact</Text>
          <View style={styles.contactInfo}>
            <Ionicons name="person" size={18} color={colors.textSecondary} />
            <View style={styles.contactDetails}>
              <Text style={styles.contactName}>{request.dispatcherContact.name}</Text>
              <Text style={styles.contactPhone}>{request.dispatcherContact.phone}</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Mandatory UX Copy */}
      <View style={styles.mandatoryNote}>
        <Ionicons name="information-circle" size={16} color={colors.info} />
        <Text style={styles.mandatoryNoteText}>
          Navigation is optional. You may choose your own route.
        </Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.escalateButton]}
          onPress={handleEscalate}
          disabled={isProcessing}
        >
          <Ionicons name="call" size={18} color={colors.textSecondary} />
          <Text style={styles.escalateButtonText}>Call Dispatcher</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.acceptButton]}
          onPress={handleAccept}
          disabled={isProcessing}
        >
          <Ionicons name="checkmark" size={18} color={colors.textInverse} />
          <Text style={styles.acceptButtonText}>
            {isProcessing ? 'Processing...' : 'Accept'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  verificationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.success + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
  },
  verificationText: {
    ...typography.small,
    color: colors.success,
    marginLeft: spacing.xs,
    fontWeight: '600',
  },
  timestamp: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  content: {
    padding: spacing.lg,
  },
  section: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  infoLabel: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  infoValue: {
    ...typography.captionBold,
    color: colors.textPrimary,
  },
  infoValueSmall: {
    ...typography.small,
    color: colors.textPrimary,
    fontFamily: 'monospace',
    flex: 1,
    textAlign: 'right',
  },
  carrierInfo: {
    alignItems: 'center',
  },
  carrierLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  carrierName: {
    ...typography.h3,
    color: colors.primary,
    textAlign: 'center',
  },
  destinationInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  destinationAddress: {
    ...typography.body,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    flex: 1,
    lineHeight: 22,
  },
  impactContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  impactItem: {
    alignItems: 'center',
    flex: 1,
  },
  impactLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  impactValue: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    textAlign: 'center',
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactDetails: {
    marginLeft: spacing.sm,
  },
  contactName: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  contactPhone: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  mandatoryNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.info + '20',
    margin: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
  },
  mandatoryNoteText: {
    ...typography.body,
    color: colors.info,
    marginLeft: spacing.sm,
    flex: 1,
    fontWeight: '600',
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    padding: spacing.lg,
    paddingTop: 0,
    gap: spacing.md,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    borderRadius: borderRadius.lg,
    flex: 1,
    ...shadows.sm,
  },
  escalateButton: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  escalateButtonText: {
    ...typography.bodyBold,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
  },
  acceptButton: {
    backgroundColor: colors.primary,
  },
  acceptButtonText: {
    ...typography.bodyBold,
    color: colors.textInverse,
    marginLeft: spacing.sm,
  },
});