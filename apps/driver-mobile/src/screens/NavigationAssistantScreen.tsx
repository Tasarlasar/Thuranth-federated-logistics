import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Linking,
  Platform,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import MapViewDirections from 'react-native-maps-directions';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useLocation } from '../hooks/useLocation';
import { RootStackParamList } from '../navigation/AppNavigator';
import { 
  GOOGLE_MAPS_CONFIG, 
  getPrivacyCompliantMapProps, 
  getPrivacyCompliantDirectionsProps,
  validateGoogleMapsPrivacyCompliance 
} from '../config/googleMapsConfig';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

type NavigationAssistantScreenRouteProp = RouteProp<RootStackParamList, 'NavigationAssistant'>;
type NavigationAssistantScreenNavigationProp = StackNavigationProp<RootStackParamList, 'NavigationAssistant'>;

export function NavigationAssistantScreen() {
  const navigation = useNavigation<NavigationAssistantScreenNavigationProp>();
  const route = useRoute<NavigationAssistantScreenRouteProp>();
  const { location } = useLocation();
  const [showMapPreview, setShowMapPreview] = useState(false);
  const [routeInfo, setRouteInfo] = useState<{
    distance: number;
    duration: number;
  } | null>(null);

  const { requestId, destination } = route.params;

  useEffect(() => {
    // Validate privacy compliance on component mount
    const isCompliant = validateGoogleMapsPrivacyCompliance();
    if (!isCompliant) {
      console.error('Google Maps configuration is not privacy compliant');
    }

    navigation.setOptions({
      title: 'Navigation Assistant',
      headerRight: () => (
        <TouchableOpacity
          style={styles.headerButton}
          onPress={() => navigation.navigate('DeliveryConfirmation', {
            parcelId: requestId,
            requestId,
          })}
        >
          <Text style={styles.headerButtonText}>Skip to Delivery</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, requestId]);

  const handleOpenInGoogleMaps = async () => {
    try {
      const scheme = Platform.select({
        ios: 'maps:0,0?q=',
        android: 'geo:0,0?q=',
      });
      
      const latLng = `${destination.latitude},${destination.longitude}`;
      const label = encodeURIComponent(destination.address);
      
      let url = '';
      if (Platform.OS === 'ios') {
        url = `${scheme}${label}@${latLng}`;
      } else {
        url = `${scheme}${latLng}(${label})`;
      }

      const canOpen = await Linking.canOpenURL(url);
      if (canOpen) {
        await Linking.openURL(url);
      } else {
        // Fallback to Google Maps web
        const webUrl = `https://www.google.com/maps/search/?api=1&query=${latLng}`;
        await Linking.openURL(webUrl);
      }
    } catch (error) {
      console.error('Failed to open maps:', error);
      Alert.alert('Error', 'Unable to open navigation app');
    }
  };

  const handleViewMapPreview = () => {
    setShowMapPreview(true);
  };

  const getRegionForCoordinates = (points: Array<{ latitude: number; longitude: number }>) => {
    let minX = points[0].latitude;
    let maxX = points[0].latitude;
    let minY = points[0].longitude;
    let maxY = points[0].longitude;

    points.forEach((point) => {
      minX = Math.min(minX, point.latitude);
      maxX = Math.max(maxX, point.latitude);
      minY = Math.min(minY, point.longitude);
      maxY = Math.max(maxY, point.longitude);
    });

    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    const deltaX = (maxX - minX) * 1.5;
    const deltaY = (maxY - minY) * 1.5;

    return {
      latitude: midX,
      longitude: midY,
      latitudeDelta: Math.max(deltaX, 0.01),
      longitudeDelta: Math.max(deltaY, 0.01),
    };
  };

  const formatDistance = (meters: number) => {
    const km = meters / 1000;
    return km >= 1 ? `${km.toFixed(1)} km` : `${Math.round(meters)} m`;
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.round(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  };

  if (!location) {
    return (
      <View style={styles.loadingContainer}>
        <Ionicons name="location" size={48} color={colors.textSecondary} />
        <Text style={styles.loadingText}>Getting your location...</Text>
        <Text style={styles.loadingSubtext}>
          Location is required for navigation assistance
        </Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Destination Info */}
      <View style={styles.destinationCard}>
        <View style={styles.destinationHeader}>
          <Ionicons name="location" size={24} color={colors.primary} />
          <Text style={styles.destinationTitle}>Delivery Destination</Text>
        </View>
        <Text style={styles.destinationAddress}>{destination.address}</Text>
        
        {routeInfo && (
          <View style={styles.routeInfo}>
            <View style={styles.routeInfoItem}>
              <Ionicons name="car" size={16} color={colors.textSecondary} />
              <Text style={styles.routeInfoText}>
                {formatDistance(routeInfo.distance)}
              </Text>
            </View>
            <View style={styles.routeInfoItem}>
              <Ionicons name="time" size={16} color={colors.textSecondary} />
              <Text style={styles.routeInfoText}>
                {formatDuration(routeInfo.duration)}
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* Privacy Notice */}
      <View style={styles.privacyNotice}>
        <Ionicons name="shield-checkmark" size={20} color={colors.info} />
        <Text style={styles.privacyNoticeText}>
          {GOOGLE_MAPS_CONFIG.COMPLIANCE.MANDATORY_UX_COPY}
        </Text>
      </View>

      {/* Navigation Options */}
      <View style={styles.navigationOptions}>
        <Text style={styles.sectionTitle}>Navigation Options</Text>
        
        <TouchableOpacity
          style={[styles.optionButton, styles.primaryOption]}
          onPress={handleOpenInGoogleMaps}
        >
          <Ionicons name="navigate" size={24} color={colors.textInverse} />
          <View style={styles.optionContent}>
            <Text style={styles.optionTitle}>Open in Google Maps</Text>
            <Text style={styles.optionSubtitle}>
              Recommended - Full navigation with turn-by-turn directions
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.textInverse} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.optionButton, styles.secondaryOption]}
          onPress={handleViewMapPreview}
        >
          <Ionicons name="map" size={24} color={colors.primary} />
          <View style={styles.optionContent}>
            <Text style={styles.optionTitleSecondary}>View Map Preview</Text>
            <Text style={styles.optionSubtitleSecondary}>
              In-app preview with suggested route (assistive only)
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Map Preview */}
      {showMapPreview && (
        <View style={styles.mapContainer}>
          <View style={styles.mapHeader}>
            <Text style={styles.mapTitle}>Route Preview (Assistive Only)</Text>
            <TouchableOpacity
              style={styles.closeMapButton}
              onPress={() => setShowMapPreview(false)}
            >
              <Ionicons name="close" size={20} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
          
          <MapView
            style={styles.map}
            {...getPrivacyCompliantMapProps()}
            initialRegion={getRegionForCoordinates([
              { latitude: location.latitude, longitude: location.longitude },
              destination,
            ])}
          >
            <Marker
              coordinate={destination}
              title="Delivery Location"
              description={destination.address}
              pinColor={colors.primary}
            />
            
            {GOOGLE_MAPS_CONFIG.API_KEY && (
              <MapViewDirections
                origin={{
                  latitude: location.latitude,
                  longitude: location.longitude,
                }}
                destination={destination}
                {...getPrivacyCompliantDirectionsProps()}
                onReady={(result) => {
                  setRouteInfo({
                    distance: result.distance * 1000, // Convert to meters
                    duration: result.duration * 60, // Convert to seconds
                  });
                }}
                onError={(errorMessage) => {
                  console.error('Directions error:', errorMessage);
                }}
              />
            )}
          </MapView>

          <View style={styles.mapDisclaimer}>
            <Ionicons name="information-circle" size={14} color={colors.warning} />
            <Text style={styles.mapDisclaimerText}>
              {GOOGLE_MAPS_CONFIG.COMPLIANCE.DATA_COLLECTION_STATEMENT}
            </Text>
          </View>
        </View>
      )}

      {/* Data Privacy Section */}
      <View style={styles.privacySection}>
        <Text style={styles.sectionTitle}>Data Privacy</Text>
        <View style={styles.privacyItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.privacyItemText}>
            No route data persistence or comparison
          </Text>
        </View>
        <View style={styles.privacyItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.privacyItemText}>
            No deviation alerts or enforced routing
          </Text>
        </View>
        <View style={styles.privacyItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.privacyItemText}>
            No performance evaluation based on routes taken
          </Text>
        </View>
        <View style={styles.privacyItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.privacyItemText}>
            Coarse GPS pings only (privacy-compliant)
          </Text>
        </View>
      </View>

      {/* Action Buttons */}
      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.deliveryButton]}
          onPress={() => navigation.navigate('DeliveryConfirmation', {
            parcelId: requestId,
            requestId,
          })}
        >
          <Ionicons name="cube" size={20} color={colors.textInverse} />
          <Text style={styles.actionButtonText}>Proceed to Delivery</Text>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.background,
    padding: spacing.xl,
  },
  loadingText: {
    ...typography.h3,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  loadingSubtext: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  headerButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  headerButtonText: {
    ...typography.captionBold,
    color: colors.primary,
  },
  destinationCard: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.md,
  },
  destinationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  destinationTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  destinationAddress: {
    ...typography.body,
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  routeInfo: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.borderLight,
  },
  routeInfoItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  routeInfoText: {
    ...typography.captionBold,
    color: colors.textPrimary,
    marginLeft: spacing.xs,
  },
  privacyNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.info + '20',
    margin: spacing.lg,
    marginTop: 0,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
  },
  privacyNoticeText: {
    ...typography.body,
    color: colors.info,
    marginLeft: spacing.sm,
    flex: 1,
    fontWeight: '600',
  },
  navigationOptions: {
    margin: spacing.lg,
    marginTop: 0,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    ...shadows.sm,
  },
  primaryOption: {
    backgroundColor: colors.primary,
  },
  secondaryOption: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  optionContent: {
    flex: 1,
    marginLeft: spacing.md,
  },
  optionTitle: {
    ...typography.bodyBold,
    color: colors.textInverse,
    marginBottom: spacing.xs,
  },
  optionTitleSecondary: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  optionSubtitle: {
    ...typography.caption,
    color: colors.textInverse + 'CC',
  },
  optionSubtitleSecondary: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  mapContainer: {
    margin: spacing.lg,
    marginTop: 0,
    backgroundColor: colors.surface,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
    ...shadows.md,
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    backgroundColor: colors.surfaceSecondary,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mapTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
  },
  closeMapButton: {
    padding: spacing.xs,
  },
  map: {
    height: 300,
  },
  mapDisclaimer: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.sm,
    backgroundColor: colors.warning + '20',
  },
  mapDisclaimerText: {
    ...typography.small,
    color: colors.warning,
    marginLeft: spacing.xs,
    flex: 1,
  },
  privacySection: {
    margin: spacing.lg,
    marginTop: 0,
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  privacyItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  privacyItemText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  actionButtons: {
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
  deliveryButton: {
    backgroundColor: colors.success,
  },
  actionButtonText: {
    ...typography.bodyBold,
    color: colors.textInverse,
    marginLeft: spacing.sm,
  },
});