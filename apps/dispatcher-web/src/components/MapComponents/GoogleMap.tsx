import React, { useEffect, useRef, useState } from 'react';
import { Driver, DriverLocation } from '../../services/supabaseService';

interface GoogleMapProps {
  drivers: Driver[];
  center?: { lat: number; lng: number };
  zoom?: number;
  height?: string;
  onDriverClick?: (driver: Driver) => void;
  showRoutes?: boolean;
  warehouseLocation?: { lat: number; lng: number; name: string };
}

// Default Bangalore coordinates
const DEFAULT_CENTER = { lat: 12.9716, lng: 77.5946 };

export function GoogleMap({
  drivers = [],
  center = DEFAULT_CENTER,
  zoom = 12,
  height = '400px',
  onDriverClick,
  showRoutes = false,
  warehouseLocation
}: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<google.maps.Map | null>(null);
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map());
  const [isLoaded, setIsLoaded] = useState(false);

  // Load Google Maps script
  useEffect(() => {
    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    
    if (!apiKey || apiKey === 'your_google_maps_api_key_here') {
      console.warn('Google Maps API key not configured');
      return;
    }

    if (window.google && window.google.maps) {
      setIsLoaded(true);
      return;
    }

    // CREDIT PROTECTION: Only load script once per session
    if (document.querySelector('script[src*="maps.googleapis.com"]')) {
      console.log('Google Maps script already loading...');
      return;
    }

    console.log('🗺️ Loading Google Maps (1 credit usage)...');
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${apiKey}&libraries=geometry`;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      console.log('✅ Google Maps loaded successfully');
      setIsLoaded(true);
    };
    script.onerror = () => {
      console.error('❌ Failed to load Google Maps');
    };
    
    document.head.appendChild(script);

    return () => {
      // Don't remove script to avoid reloading
      console.log('🛡️ Keeping Google Maps script loaded to save credits');
    };
  }, []);

  // Initialize map
  useEffect(() => {
    if (!isLoaded || !mapRef.current || mapInstanceRef.current) return;

    mapInstanceRef.current = new google.maps.Map(mapRef.current, {
      center,
      zoom,
      mapTypeId: google.maps.MapTypeId.ROADMAP,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });
  }, [isLoaded, center, zoom]);

  // Update driver markers
  useEffect(() => {
    if (!mapInstanceRef.current || !isLoaded) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current.clear();

    // Add warehouse marker if provided
    if (warehouseLocation) {
      const warehouseMarker = new google.maps.Marker({
        position: warehouseLocation,
        map: mapInstanceRef.current,
        title: warehouseLocation.name,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <circle cx="16" cy="16" r="12" fill="#4F46E5" stroke="white" stroke-width="2"/>
              <text x="16" y="20" text-anchor="middle" fill="white" font-size="16">🏭</text>
            </svg>
          `),
          scaledSize: new google.maps.Size(32, 32),
          anchor: new google.maps.Point(16, 16)
        }
      });

      markersRef.current.set('warehouse', warehouseMarker);
    }

    // Add driver markers
    drivers.forEach(driver => {
      if (!driver.current_location) return;

      const position = {
        lat: driver.current_location.lat,
        lng: driver.current_location.lng
      };

      const statusColor = getStatusColor(driver.status);
      const vehicleIcon = getVehicleIcon(driver.vehicle_type);

      const marker = new google.maps.Marker({
        position,
        map: mapInstanceRef.current,
        title: `${driver.name} - ${driver.status}`,
        icon: {
          url: 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent(`
            <svg width="32" height="32" viewBox="0 0 32 32" xmlns="http://www.w3.org/2000/svg">
              <circle cx="16" cy="16" r="12" fill="${statusColor}" stroke="white" stroke-width="2"/>
              <text x="16" y="20" text-anchor="middle" fill="white" font-size="12">${vehicleIcon}</text>
            </svg>
          `),
          scaledSize: new google.maps.Size(32, 32),
          anchor: new google.maps.Point(16, 16)
        }
      });

      // Add click listener
      if (onDriverClick) {
        marker.addListener('click', () => onDriverClick(driver));
      }

      // Add info window
      const infoWindow = new google.maps.InfoWindow({
        content: `
          <div style="padding: 8px; min-width: 200px;">
            <h3 style="margin: 0 0 8px 0; color: #1f2937;">${driver.name}</h3>
            <p style="margin: 4px 0; color: #6b7280;"><strong>Status:</strong> ${driver.status}</p>
            <p style="margin: 4px 0; color: #6b7280;"><strong>Vehicle:</strong> ${driver.vehicle_type}</p>
            <p style="margin: 4px 0; color: #6b7280;"><strong>License:</strong> ${driver.vehicle_license_plate || 'N/A'}</p>
            <p style="margin: 4px 0; color: #6b7280;"><strong>Zone:</strong> ${driver.current_zone || 'N/A'}</p>
            <p style="margin: 4px 0; color: #6b7280;"><strong>Speed:</strong> ${driver.current_location.speed || 0} km/h</p>
          </div>
        `
      });

      marker.addListener('click', () => {
        // Close other info windows
        markersRef.current.forEach((otherMarker, key) => {
          if (key !== driver.id && (otherMarker as any).infoWindow) {
            (otherMarker as any).infoWindow.close();
          }
        });
        
        infoWindow.open(mapInstanceRef.current, marker);
      });

      (marker as any).infoWindow = infoWindow;
      markersRef.current.set(driver.id, marker);
    });

    // Fit bounds to show all markers
    if (drivers.length > 0 || warehouseLocation) {
      const bounds = new google.maps.LatLngBounds();
      
      if (warehouseLocation) {
        bounds.extend(warehouseLocation);
      }
      
      drivers.forEach(driver => {
        if (driver.current_location) {
          bounds.extend({
            lat: driver.current_location.lat,
            lng: driver.current_location.lng
          });
        }
      });

      mapInstanceRef.current.fitBounds(bounds);
      
      // Don't zoom in too much for single markers
      google.maps.event.addListenerOnce(mapInstanceRef.current, 'bounds_changed', () => {
        if (mapInstanceRef.current && mapInstanceRef.current.getZoom()! > 15) {
          mapInstanceRef.current.setZoom(15);
        }
      });
    }
  }, [drivers, isLoaded, onDriverClick, warehouseLocation]);

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'available': return '#10B981'; // green
      case 'busy': return '#F59E0B'; // yellow
      case 'offline': return '#EF4444'; // red
      default: return '#6B7280'; // gray
    }
  };

  const getVehicleIcon = (vehicleType: string): string => {
    switch (vehicleType) {
      case 'SMALL': return '🛵';
      case 'MEDIUM': return '🚗';
      case 'LARGE': return '🚛';
      default: return '🚐';
    }
  };

  if (!isLoaded) {
    return (
      <div 
        style={{ height }} 
        className="flex items-center justify-center bg-gray-100 rounded-lg"
      >
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-gray-600">Loading map...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      <div 
        ref={mapRef} 
        style={{ height }} 
        className="w-full rounded-lg shadow-sm border border-gray-200"
      />
      
      {/* Map Legend */}
      <div className="absolute top-4 right-4 bg-white p-3 rounded-lg shadow-lg border border-gray-200">
        <h4 className="text-sm font-medium text-gray-900 mb-2">Legend</h4>
        <div className="space-y-1 text-xs">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>Available</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
            <span>Busy</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>Offline</span>
          </div>
          {warehouseLocation && (
            <div className="flex items-center space-x-2">
              <div className="w-3 h-3 rounded-full bg-blue-600"></div>
              <span>Warehouse</span>
            </div>
          )}
        </div>
      </div>

      {/* Credit Usage Info */}
      <div className="absolute bottom-4 right-4 bg-green-50 border border-green-200 p-2 rounded text-xs text-green-800">
        💡 Credit-efficient: Static map, no auto-refresh
      </div>
    </div>
  );
}