import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useLocation } from '../hooks/useLocation';
import { useNotifications } from '../providers/NotificationProvider';
import { useAuth } from '../hooks/useAuth';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

type PrivacyConsentScreenNavigationProp = StackNavigationProp<RootStackParamList>;

interface ConsentItem {
  id: string;
  title: string;
  description: string;
  required: boolean;
  granted: boolean;
}

export function PrivacyConsentScreen() {
  const navigation = useNavigation<PrivacyConsentScreenNavigationProp>();
  const { completeOnboarding } = useAuth();
  const { requestPermission: requestLocationPermission } = useLocation();
  const { requestPermission: requestNotificationPermission } = useNotifications();

  const [consents, setConsents] = useState<ConsentItem[]>([
    {
      id: 'location',
      title: 'Location Services',
      description: 'Required for delivery confirmation and operational safety. We collect only coarse GPS pings with adjustable frequency for battery optimization.',
      required: true,
      granted: false,
    },
    {
      id: 'notifications',
      title: 'Push Notifications',
      description: 'Required to receive assistance requests and important updates from dispatchers.',
      required: true,
      granted: false,
    },
    {
      id: 'data_collection',
      title: 'Minimal Data Collection',
      description: 'We collect only essential data: delivery timestamps, coarse location for confirmation, and optional photos/signatures. No navigation routes are stored or evaluated.',
      required: true,
      granted: false,
    },
    {
      id: 'navigation_assistance',
      title: 'Navigation Assistance (Optional)',
      description: 'Optional map preview and Google Maps integration. Route choice remains entirely with you and is never evaluated or monitored.',
      required: false,
      granted: true,
    },
  ]);

  const handleConsentToggle = async (id: string) => {
    const consent = consents.find(c => c.id === id);
    if (!consent) return;

    if (consent.required && consent.granted) {
      Alert.alert(
        'Required Permission',
        'This permission is required for the app to function properly.',
        [{ text: 'OK' }]
      );
      return;
    }

    let permissionGranted = !consent.granted;

    // Request actual system permissions for location and notifications
    if (id === 'location' && permissionGranted) {
      try {
        permissionGranted = await requestLocationPermission();
      } catch (error) {
        console.error('Location permission request failed:', error);
        permissionGranted = false;
      }
    }

    if (id === 'notifications' && permissionGranted) {
      try {
        permissionGranted = await requestNotificationPermission();
      } catch (error) {
        console.error('Notification permission request failed:', error);
        permissionGranted = false;
      }
    }

    setConsents(prev => prev.map(c => 
      c.id === id ? { ...c, granted: permissionGranted } : c
    ));
  };

  const handleContinue = async () => {
    const requiredConsents = consents.filter(c => c.required);
    const allRequiredGranted = requiredConsents.every(c => c.granted);

    if (!allRequiredGranted) {
      Alert.alert(
        'Required Permissions',
        'Please grant all required permissions to continue using the app.',
        [{ text: 'OK' }]
      );
      return;
    }

    // Complete onboarding
    await completeOnboarding();
    
    // Navigate to main app
    navigation.replace('MainTabs');
  };

  const handleViewPrivacyPolicy = () => {
    navigation.navigate('Privacy');
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="shield-checkmark" size={64} color={colors.primary} />
        <Text style={styles.title}>Privacy & Consent</Text>
        <Text style={styles.subtitle}>
          Your privacy and autonomy are our top priorities. 
          Please review and grant the necessary permissions.
        </Text>
      </View>

      <View style={styles.complianceStatement}>
        <Ionicons name="information-circle" size={20} color={colors.info} />
        <Text style={styles.complianceStatementText}>
          "Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated."
        </Text>
      </View>

      {consents.map((consent) => (
        <View key={consent.id} style={styles.consentItem}>
          <View style={styles.consentHeader}>
            <View style={styles.consentTitleContainer}>
              <Text style={styles.consentTitle}>{consent.title}</Text>
              {consent.required && (
                <View style={styles.requiredBadge}>
                  <Text style={styles.requiredBadgeText}>Required</Text>
                </View>
              )}
            </View>
            <Switch
              value={consent.granted}
              onValueChange={() => handleConsentToggle(consent.id)}
              trackColor={{ false: colors.borderLight, true: colors.primaryLight }}
              thumbColor={consent.granted ? colors.primary : colors.textTertiary}
            />
          </View>
          <Text style={styles.consentDescription}>{consent.description}</Text>
        </View>
      ))}

      <View style={styles.dataMinimizationSection}>
        <Text style={styles.sectionTitle}>Data Minimization Principles</Text>
        <View style={styles.principleItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.principleText}>
            No route data persistence or comparison
          </Text>
        </View>
        <View style={styles.principleItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.principleText}>
            No deviation alerts or enforced routing
          </Text>
        </View>
        <View style={styles.principleItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.principleText}>
            No performance evaluation based on navigation choices
          </Text>
        </View>
        <View style={styles.principleItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.principleText}>
            Anonymous feedback collection (when provided)
          </Text>
        </View>
        <View style={styles.principleItem}>
          <Ionicons name="checkmark-circle" size={16} color={colors.success} />
          <Text style={styles.principleText}>
            Architectural separation: no navigation data flows to business logic
          </Text>
        </View>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.privacyButton]}
          onPress={handleViewPrivacyPolicy}
        >
          <Ionicons name="document-text" size={18} color={colors.primary} />
          <Text style={styles.privacyButtonText}>View Privacy Policy</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.continueButton]}
          onPress={handleContinue}
        >
          <Text style={styles.continueButtonText}>Continue</Text>
          <Ionicons name="arrow-forward" size={18} color={colors.textInverse} />
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          By continuing, you acknowledge that you have read and understood our privacy practices.
        </Text>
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
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  title: {
    ...typography.h1,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
  complianceStatement: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: colors.info + '20',
    margin: spacing.lg,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.info,
  },
  complianceStatementText: {
    ...typography.body,
    color: colors.info,
    marginLeft: spacing.sm,
    flex: 1,
    fontWeight: '600',
    lineHeight: 22,
  },
  consentItem: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  consentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  consentTitleContainer: {
    flex: 1,
    marginRight: spacing.md,
  },
  consentTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  requiredBadge: {
    backgroundColor: colors.warning + '20',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.sm,
    alignSelf: 'flex-start',
  },
  requiredBadgeText: {
    ...typography.small,
    color: colors.warning,
    fontWeight: '600',
  },
  consentDescription: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  dataMinimizationSection: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  principleItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  principleText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
    flex: 1,
  },
  actionButtons: {
    flexDirection: 'row',
    padding: spacing.lg,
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
  privacyButton: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  privacyButtonText: {
    ...typography.bodyBold,
    color: colors.primary,
    marginLeft: spacing.sm,
  },
  continueButton: {
    backgroundColor: colors.primary,
  },
  continueButtonText: {
    ...typography.bodyBold,
    color: colors.textInverse,
    marginRight: spacing.sm,
  },
  footer: {
    padding: spacing.lg,
    paddingTop: 0,
  },
  footerText: {
    ...typography.caption,
    color: colors.textTertiary,
    textAlign: 'center',
    lineHeight: 18,
  },
});