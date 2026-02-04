import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  TextInput,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useLocation } from '../hooks/useLocation';
import { api } from '../services/api';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

type DeliveryConfirmationScreenRouteProp = RouteProp<RootStackParamList, 'DeliveryConfirmation'>;
type DeliveryConfirmationScreenNavigationProp = StackNavigationProp<RootStackParamList, 'DeliveryConfirmation'>;

interface DeliveryData {
  photo?: string;
  signature?: string;
  otp?: string;
  recipientName?: string;
}

export function DeliveryConfirmationScreen() {
  const navigation = useNavigation<DeliveryConfirmationScreenNavigationProp>();
  const route = useRoute<DeliveryConfirmationScreenRouteProp>();
  const { location } = useLocation();
  
  const [deliveryData, setDeliveryData] = useState<DeliveryData>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmationMethod, setConfirmationMethod] = useState<'photo' | 'signature' | 'otp'>('photo');
  const [hasPickupConfirmed, setHasPickupConfirmed] = useState(false);

  const { parcelId, requestId } = route.params;

  useEffect(() => {
    navigation.setOptions({
      title: 'Delivery Confirmation',
      headerLeft: () => (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.goBack()}
        >
          <Ionicons name="arrow-back" size={24} color={colors.primary} />
        </TouchableOpacity>
      ),
    });
  }, [navigation]);

  const handlePickupConfirmation = async () => {
    if (!location) {
      Alert.alert('Location Required', 'Location is required for pickup confirmation');
      return;
    }

    try {
      setIsSubmitting(true);
      await api.confirmPickup(parcelId, {
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        timestamp: new Date().toISOString(),
      });
      
      setHasPickupConfirmed(true);
      Alert.alert('Success', 'Pickup confirmed successfully');
    } catch (error) {
      console.error('Pickup confirmation failed:', error);
      Alert.alert('Error', 'Failed to confirm pickup. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTakePhoto = async () => {
    const { status } = await Camera.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission Required', 'Camera permission is required to take photos');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.7, // Reduce quality for minimal data collection
    });

    if (!result.canceled && result.assets[0]) {
      setDeliveryData(prev => ({
        ...prev,
        photo: result.assets[0].uri,
      }));
    }
  };

  const handleDeliveryConfirmation = async () => {
    if (!location) {
      Alert.alert('Location Required', 'Location is required for delivery confirmation');
      return;
    }

    if (!hasPickupConfirmed) {
      Alert.alert('Pickup Required', 'Please confirm pickup before delivery');
      return;
    }

    // Validate required confirmation method
    if (confirmationMethod === 'photo' && !deliveryData.photo) {
      Alert.alert('Photo Required', 'Please take a photo for delivery confirmation');
      return;
    }

    if (confirmationMethod === 'otp' && !deliveryData.otp?.trim()) {
      Alert.alert('OTP Required', 'Please enter the OTP for delivery confirmation');
      return;
    }

    try {
      setIsSubmitting(true);
      
      await api.confirmDelivery(parcelId, {
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
        },
        timestamp: new Date().toISOString(),
        photo: deliveryData.photo,
        signature: deliveryData.signature,
        otp: deliveryData.otp,
        recipientName: deliveryData.recipientName?.trim(),
      });

      Alert.alert(
        'Delivery Confirmed',
        'Delivery has been confirmed successfully. Data will be synced when online.',
        [
          {
            text: 'Skip Feedback',
            onPress: () => navigation.popToTop(),
          },
          {
            text: 'Provide Feedback',
            onPress: () => {
              navigation.replace('Feedback', { parcelId });
            },
          },
        ]
      );
    } catch (error) {
      console.error('Delivery confirmation failed:', error);
      Alert.alert('Error', 'Failed to confirm delivery. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatLocation = (loc: { latitude: number; longitude: number }) => {
    return `${loc.latitude.toFixed(4)}, ${loc.longitude.toFixed(4)}`;
  };

  return (
    <ScrollView style={styles.container}>
      {/* Parcel Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Parcel Information</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Parcel ID:</Text>
          <Text style={styles.infoValue}>{parcelId}</Text>
        </View>
        {requestId && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Request ID:</Text>
            <Text style={styles.infoValue}>{requestId}</Text>
          </View>
        )}
      </View>

      {/* Location Information */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Location Data (Coarse GPS)</Text>
        {location ? (
          <View style={styles.locationInfo}>
            <Ionicons name="location" size={16} color={colors.success} />
            <Text style={styles.locationText}>
              {formatLocation(location)} (±{location.accuracy?.toFixed(0) || 'Unknown'}m)
            </Text>
          </View>
        ) : (
          <View style={styles.locationInfo}>
            <Ionicons name="location-outline" size={16} color={colors.warning} />
            <Text style={styles.locationText}>Getting location...</Text>
          </View>
        )}
        <Text style={styles.locationNote}>
          Only coarse location is collected for delivery confirmation
        </Text>
      </View>

      {/* Pickup Confirmation */}
      {!hasPickupConfirmed && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Step 1: Confirm Pickup</Text>
          <Text style={styles.sectionDescription}>
            Confirm that you have picked up the parcel
          </Text>
          <TouchableOpacity
            style={[styles.actionButton, styles.pickupButton]}
            onPress={handlePickupConfirmation}
            disabled={isSubmitting || !location}
          >
            <Ionicons name="cube" size={20} color={colors.textInverse} />
            <Text style={styles.actionButtonText}>
              {isSubmitting ? 'Confirming...' : 'Confirm Pickup'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Delivery Confirmation */}
      {hasPickupConfirmed && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Step 2: Delivery Confirmation Method</Text>
            <Text style={styles.sectionDescription}>
              Choose your preferred confirmation method (all optional)
            </Text>
            
            <View style={styles.methodSelector}>
              <TouchableOpacity
                style={[
                  styles.methodButton,
                  confirmationMethod === 'photo' && styles.methodButtonActive,
                ]}
                onPress={() => setConfirmationMethod('photo')}
              >
                <Ionicons 
                  name="camera" 
                  size={20} 
                  color={confirmationMethod === 'photo' ? colors.textInverse : colors.textSecondary} 
                />
                <Text style={[
                  styles.methodButtonText,
                  confirmationMethod === 'photo' && styles.methodButtonTextActive,
                ]}>
                  Photo
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodButton,
                  confirmationMethod === 'signature' && styles.methodButtonActive,
                ]}
                onPress={() => setConfirmationMethod('signature')}
              >
                <Ionicons 
                  name="create" 
                  size={20} 
                  color={confirmationMethod === 'signature' ? colors.textInverse : colors.textSecondary} 
                />
                <Text style={[
                  styles.methodButtonText,
                  confirmationMethod === 'signature' && styles.methodButtonTextActive,
                ]}>
                  Signature
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.methodButton,
                  confirmationMethod === 'otp' && styles.methodButtonActive,
                ]}
                onPress={() => setConfirmationMethod('otp')}
              >
                <Ionicons 
                  name="keypad" 
                  size={20} 
                  color={confirmationMethod === 'otp' ? colors.textInverse : colors.textSecondary} 
                />
                <Text style={[
                  styles.methodButtonText,
                  confirmationMethod === 'otp' && styles.methodButtonTextActive,
                ]}>
                  OTP
                </Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Confirmation Method Implementation */}
          <View style={styles.section}>
            {confirmationMethod === 'photo' && (
              <View>
                <Text style={styles.methodTitle}>Photo Confirmation</Text>
                {deliveryData.photo ? (
                  <View style={styles.photoContainer}>
                    <Image source={{ uri: deliveryData.photo }} style={styles.photo} />
                    <TouchableOpacity
                      style={styles.retakeButton}
                      onPress={handleTakePhoto}
                    >
                      <Text style={styles.retakeButtonText}>Retake Photo</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.photoButton}
                    onPress={handleTakePhoto}
                  >
                    <Ionicons name="camera" size={32} color={colors.primary} />
                    <Text style={styles.photoButtonText}>Take Photo</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {confirmationMethod === 'signature' && (
              <View>
                <Text style={styles.methodTitle}>Signature Confirmation</Text>
                <View style={styles.signatureContainer}>
                  <Text style={styles.signatureNote}>
                    Signature capture will be implemented in a future update
                  </Text>
                </View>
              </View>
            )}

            {confirmationMethod === 'otp' && (
              <View>
                <Text style={styles.methodTitle}>OTP Confirmation</Text>
                <TextInput
                  style={styles.otpInput}
                  value={deliveryData.otp || ''}
                  onChangeText={(text) => setDeliveryData(prev => ({ ...prev, otp: text }))}
                  placeholder="Enter OTP from recipient"
                  placeholderTextColor={colors.textTertiary}
                  keyboardType="numeric"
                  maxLength={6}
                />
              </View>
            )}

            {/* Optional Recipient Name */}
            <View style={styles.optionalField}>
              <Text style={styles.optionalFieldLabel}>Recipient Name (Optional)</Text>
              <TextInput
                style={styles.textInput}
                value={deliveryData.recipientName || ''}
                onChangeText={(text) => setDeliveryData(prev => ({ ...prev, recipientName: text }))}
                placeholder="Enter recipient name"
                placeholderTextColor={colors.textTertiary}
              />
            </View>
          </View>

          {/* Data Privacy Notice */}
          <View style={styles.privacyNotice}>
            <Ionicons name="shield-checkmark" size={16} color={colors.info} />
            <Text style={styles.privacyNoticeText}>
              Only essential delivery confirmation data is collected. 
              Photos and signatures are stored securely and used only for delivery verification.
            </Text>
          </View>

          {/* Confirm Delivery Button */}
          <View style={styles.actionContainer}>
            <TouchableOpacity
              style={[styles.actionButton, styles.deliveryButton]}
              onPress={handleDeliveryConfirmation}
              disabled={isSubmitting || !location}
            >
              <Ionicons name="checkmark-circle" size={20} color={colors.textInverse} />
              <Text style={styles.actionButtonText}>
                {isSubmitting ? 'Confirming...' : 'Confirm Delivery'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  headerButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  section: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  sectionDescription: {
    ...typography.caption,
    color: colors.textSecondary,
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
  locationInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  locationText: {
    ...typography.caption,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
    fontFamily: 'monospace',
  },
  locationNote: {
    ...typography.small,
    color: colors.textTertiary,
    fontStyle: 'italic',
  },
  methodSelector: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  methodButton: {
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: colors.border,
    flex: 0.3,
  },
  methodButtonActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  methodButtonText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  methodButtonTextActive: {
    color: colors.textInverse,
  },
  methodTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  photoContainer: {
    alignItems: 'center',
  },
  photo: {
    width: 200,
    height: 150,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
  },
  retakeButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.md,
  },
  retakeButtonText: {
    ...typography.captionBold,
    color: colors.textPrimary,
  },
  photoButton: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  photoButtonText: {
    ...typography.body,
    color: colors.primary,
    marginTop: spacing.sm,
  },
  signatureContainer: {
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
  },
  signatureNote: {
    ...typography.caption,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  otpInput: {
    ...typography.h2,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    textAlign: 'center',
    color: colors.textPrimary,
    letterSpacing: 4,
  },
  optionalField: {
    marginTop: spacing.lg,
  },
  optionalFieldLabel: {
    ...typography.captionBold,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  textInput: {
    ...typography.body,
    backgroundColor: colors.surfaceSecondary,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    color: colors.textPrimary,
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.info + '20',
    margin: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
  },
  privacyNoticeText: {
    ...typography.caption,
    color: colors.info,
    marginLeft: spacing.sm,
    flex: 1,
    lineHeight: 18,
  },
  actionContainer: {
    padding: spacing.lg,
    paddingTop: 0,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  pickupButton: {
    backgroundColor: colors.warning,
  },
  deliveryButton: {
    backgroundColor: colors.success,
  },
  actionButtonText: {
    ...typography.bodyBold,
    color: colors.textInverse,
    marginLeft: spacing.sm,
  },
});