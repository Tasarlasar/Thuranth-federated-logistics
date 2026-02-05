import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useLocation } from '../hooks/useLocation';
import { colors, spacing, typography, borderRadius } from '../theme';
import { getPrivacyCompliantMapProps } from '../config/googleMapsConfig';

interface NavigationAssistantScreenProps {
  route: {
    params: {
      parcelId: string;
      destination: {
        address: string;
        latitude: number;
        longitude: number;
      };
      estimatedImpact: {
        minutes: number;
        kilometers: number;
      };
    };
  };
}

export function NavigationAssistantScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { location } = useLocation();
  const [showPrivacyStatement, setShowPrivacyStatement] = useState(true);

  const { parcelId, destination, estimatedImpact } = route.params as NavigationAssistantScreenProps['route']['params'];

  const mapProps = getPrivacyCompliantMapProps();

  const currentLocation = location ? {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
  } : {
    latitude: 12.9716,
    longitude: 77.5946,
  };

  const region = {
    latitude: (currentLocation.latitude + destination.latitude) / 2,
    longitude: (currentLocation.longitude + destination.longitude) / 2,
    latitudeDelta: Math.abs(currentLocation.latitude - destination.latitude) * 1.5 || 0.01,
    longitudeDelta: Math.abs(currentLocation.longitude - destination.longitude) * 1.5 || 0.01,
  };

  const handleOpenInGoogleMaps = () => {
    const url = Platform.select({
      ios: `maps:0,0?q=${destination.latitude},${destination.longitude}`,
      android: `geo:0,0?q=${destination.latitude},${destination.longitude}`,
    });

    if (url) {
      Linking.canOpenURL(url).then(supported => {
        if (supported) {
          Linking.openURL(url);
        } else {
          // Fallback to Google Maps web
          const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;
          Linking.openURL(webUrl);
        }
      });
    }
  };

  const handleStartDelivery = () => {
    Alert.alert(
      'Start Delivery',
      'Are you ready to start the delivery for this parcel?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start',
          onPress: () => {
            // Navigate to delivery confirmation screen
            navigation.navigate('DeliveryConfirmation', { parcelId });
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* Privacy Statement Banner */}
      {showPrivacyStatement && (
        <View style={styles.privacyBanner}>
          <View style={styles.privacyContent}>
            <Ionicons name="shield-checkmark" size={20} color={colors.info} />
            <Text style={styles.privacyText}>
              Navigation is optional. You may choose your own route.
            </Text>
            <TouchableOpacity
              onPress={() => setShowPrivacyStatement(false)}
              style={styles.privacyClose}
            >
              <Ionicons name="close" size={16} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Map View */}
      <View style={styles.mapContainer}>
        <MapView
          {...mapProps}
          style={styles.map}
          region={region}
          provider={PROVIDER_GOOGLE}
        >
          {/* Current Location Marker */}
          <Marker
            coordinate={currentLocation}
            title="Your Location"
            pinColor={colors.primary}
          />
          
          {/* Destination Marker */}
          <Marker
            coordinate={destination}
            title="Delivery Destination"
            description={destination.address}
            pinColor={colors.success}
          />
        </MapView>

        {/* Map Overlay Info */}
        <View style={styles.mapOverlay}>
          <View style={styles.impactCard}>
            <Text style={styles.impactTitle}>Estimated Impact</Text>
            <View style={styles.impactRow}>
              <Ionicons name="time" size={16} color={colors.textSecondary} />
              <Text style={styles.impactText}>+{estimatedImpact.minutes} minutes</Text>
            </View>
            <View style={styles.impactRow}>
              <Ionicons name="car" size={16} color={colors.textSecondary} />
              <Text style={styles.impactText}>+{estimatedImpact.kilometers} km</Text>
            </View>
          </View>
        </View>
      </View>

      {/* Destination Info */}
      <View style={styles.destinationCard}>
        <View style={styles.destinationHeader}>
          <Ionicons name="location" size={24} color={colors.primary} />
          <View style={styles.destinationInfo}>
            <Text style={styles.destinationTitle}>Delivery Destination</Text>
            <Text style={styles.destinationAddress}>{destination.address}</Text>
          </View>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={handleOpenInGoogleMaps}
        >
          <Ionicons name="navigate" size={20} color={colors.primary} />
          <Text style={styles.secondaryButtonText}>Open in Google Maps</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.primaryButton]}
          onPress={handleStartDelivery}
        >
          <Ionicons name="checkmark-circle" size={20} color={colors.textInverse} />
          <Text style={styles.primaryButtonText}>Start Delivery</Text>
        </TouchableOpacity>
      </View>

      {/* Privacy Statement */}
      <View style={styles.privacyFooter}>
        <Text style={styles.privacyFooterText}>
          Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  privacyBanner: {
    backgroundColor: colors.info + '10',
    borderBottomWidth: 1,
    borderBottomColor: colors.info + '20',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  privacyContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  privacyText: {
    ...typography.caption,
    color: colors.info,
    flex: 1,
    marginLeft: spacing.xs,
  },
  privacyClose: {
    padding: spacing.xs,
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  map: {
    flex: 1,
  },
  mapOverlay: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
  },
  impactCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    shadowColor: colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  impactTitle: {
    ...typography.captionBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  impactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  impactText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.xs,
  },
  destinationCard: {
    backgroundColor: colors.surface,
    margin: spacing.md,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    shadowColor: colors.shadow,
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  destinationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  destinationInfo: {
    flex: 1,
    marginLeft: spacing.md,
  },
  destinationTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  destinationAddress: {
    ...typography.body,
    color: colors.textSecondary,
  },
  actionButtons: {
    flexDirection: 'row',
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.md,
    gap: spacing.md,
  },
  button: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.xs,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  secondaryButton: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primaryButtonText: {
    ...typography.bodyBold,
    color: colors.textInverse,
  },
  secondaryButtonText: {
    ...typography.bodyBold,
    color: colors.primary,
  },
  privacyFooter: {
    backgroundColor: colors.surfaceSecondary,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  privacyFooterText: {
    ...typography.small,
    color: colors.textTertiary,
    textAlign: 'center',
  },
});