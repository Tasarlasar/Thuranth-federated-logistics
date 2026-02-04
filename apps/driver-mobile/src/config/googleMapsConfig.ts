/**
 * Google Maps SDK Configuration with Privacy Constraints
 * 
 * This configuration ensures that Google Maps integration follows
 * the assistive, non-enforcing design principles of the Thuranth platform.
 */

export const GOOGLE_MAPS_CONFIG = {
  // API Key from environment
  API_KEY: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || '',
  
  // Privacy-compliant map configuration
  MAP_CONFIG: {
    // Use Google as provider for consistency
    provider: 'google' as const,
    
    // Show user location for context
    showsUserLocation: true,
    
    // Show traffic for assistive information
    showsTraffic: true,
    
    // Disable location button to prevent confusion
    showsMyLocationButton: false,
    
    // Disable toolbar to prevent unintended actions
    toolbarEnabled: false,
    
    // Disable compass for cleaner interface
    showsCompass: false,
    
    // Disable scale for minimal interface
    showsScale: false,
  },
  
  // Directions API configuration
  DIRECTIONS_CONFIG: {
    // Stroke width for route visualization
    strokeWidth: 4,
    
    // Primary color for route
    strokeColor: '#3B82F6', // colors.primary
    
    // Disable waypoint optimization to respect driver choice
    optimizeWaypoints: false,
    
    // Disable alternative routes to avoid confusion
    alternatives: false,
    
    // Use driving mode
    mode: 'driving' as const,
    
    // Avoid tolls and highways based on preference
    avoidTolls: false,
    avoidHighways: false,
  },
  
  // Location services configuration
  LOCATION_CONFIG: {
    // Use balanced accuracy for privacy (coarse GPS)
    accuracy: 'balanced' as const,
    
    // 30-second intervals for battery optimization
    timeInterval: 30000,
    
    // 100-meter distance threshold
    distanceInterval: 100,
    
    // Enable background location only when on duty
    enableBackgroundLocationUpdates: false,
  },
  
  // Privacy constraints and exclusions
  PRIVACY_CONSTRAINTS: {
    // Explicitly disabled features
    DISABLED_FEATURES: [
      'Navigation SDK with enforcement',
      'Turn-by-turn telemetry logging',
      'Speed monitoring',
      'Route deviation detection',
      'ETA compliance scoring',
      'Performance evaluation based on routes',
      'Route data persistence',
      'Navigation behavior tracking',
    ],
    
    // Data collection limitations
    DATA_COLLECTION: {
      // What we collect
      ALLOWED: [
        'Periodic coarse GPS coordinates',
        'Delivery confirmation location',
        'Delivery timestamps',
        'Optional map preview interactions',
      ],
      
      // What we explicitly do NOT collect
      FORBIDDEN: [
        'Turn-by-turn navigation routes',
        'Exact navigation paths',
        'Speed data',
        'Driver behavior metrics',
        'Route deviation data',
        'Navigation performance metrics',
        'Detailed location tracking',
      ],
    },
    
    // Architectural separation requirements
    ARCHITECTURAL_SEPARATION: {
      description: 'Navigation data must never flow to business logic',
      requirements: [
        'No route data flows to decision engine',
        'No navigation metrics in trust evaluation',
        'No performance scoring based on routes',
        'Complete separation of navigation and business logic',
      ],
    },
  },
  
  // Compliance statements
  COMPLIANCE: {
    MANDATORY_UX_COPY: 'Navigation is optional. You may choose your own route.',
    
    PRIVACY_STATEMENT: 'Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated.',
    
    DATA_COLLECTION_STATEMENT: 'We collect only minimal location data required for delivery confirmation and operational safety. Navigation routes are never monitored or evaluated.',
  },
};

/**
 * Validates that the Google Maps configuration meets privacy requirements
 */
export function validateGoogleMapsPrivacyCompliance(): boolean {
  const checks = [
    // API key is configured
    !!GOOGLE_MAPS_CONFIG.API_KEY,
    
    // Toolbar is disabled
    !GOOGLE_MAPS_CONFIG.MAP_CONFIG.toolbarEnabled,
    
    // Location button is disabled
    !GOOGLE_MAPS_CONFIG.MAP_CONFIG.showsMyLocationButton,
    
    // Waypoint optimization is disabled
    !GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.optimizeWaypoints,
    
    // Background location is disabled by default
    !GOOGLE_MAPS_CONFIG.LOCATION_CONFIG.enableBackgroundLocationUpdates,
  ];
  
  const isCompliant = checks.every(check => check);
  
  if (!isCompliant) {
    console.warn('Google Maps configuration does not meet privacy requirements');
  }
  
  return isCompliant;
}

/**
 * Gets the privacy-compliant map view props
 */
export function getPrivacyCompliantMapProps() {
  return {
    provider: GOOGLE_MAPS_CONFIG.MAP_CONFIG.provider,
    showsUserLocation: GOOGLE_MAPS_CONFIG.MAP_CONFIG.showsUserLocation,
    showsTraffic: GOOGLE_MAPS_CONFIG.MAP_CONFIG.showsTraffic,
    showsMyLocationButton: GOOGLE_MAPS_CONFIG.MAP_CONFIG.showsMyLocationButton,
    toolbarEnabled: GOOGLE_MAPS_CONFIG.MAP_CONFIG.toolbarEnabled,
    showsCompass: GOOGLE_MAPS_CONFIG.MAP_CONFIG.showsCompass,
    showsScale: GOOGLE_MAPS_CONFIG.MAP_CONFIG.showsScale,
  };
}

/**
 * Gets the privacy-compliant directions props
 */
export function getPrivacyCompliantDirectionsProps() {
  return {
    apikey: GOOGLE_MAPS_CONFIG.API_KEY,
    strokeWidth: GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.strokeWidth,
    strokeColor: GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.strokeColor,
    optimizeWaypoints: GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.optimizeWaypoints,
    mode: GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.mode,
    avoidTolls: GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.avoidTolls,
    avoidHighways: GOOGLE_MAPS_CONFIG.DIRECTIONS_CONFIG.avoidHighways,
  };
}

/**
 * Gets the privacy-compliant location configuration
 */
export function getPrivacyCompliantLocationConfig() {
  return {
    accuracy: GOOGLE_MAPS_CONFIG.LOCATION_CONFIG.accuracy,
    timeInterval: GOOGLE_MAPS_CONFIG.LOCATION_CONFIG.timeInterval,
    distanceInterval: GOOGLE_MAPS_CONFIG.LOCATION_CONFIG.distanceInterval,
    enableBackgroundLocationUpdates: GOOGLE_MAPS_CONFIG.LOCATION_CONFIG.enableBackgroundLocationUpdates,
  };
}