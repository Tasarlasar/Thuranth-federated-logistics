import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius } from '../theme';

interface PrivacySectionProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  children: React.ReactNode;
}

function PrivacySection({ icon, title, children }: PrivacySectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      <View style={styles.sectionContent}>
        {children}
      </View>
    </View>
  );
}

export function PrivacyScreen() {
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="shield-checkmark" size={48} color={colors.primary} />
        <Text style={styles.title}>Privacy Policy</Text>
        <Text style={styles.subtitle}>
          Your privacy and autonomy are our top priorities
        </Text>
      </View>

      <PrivacySection icon="location" title="Location Data Collection">
        <Text style={styles.paragraph}>
          We collect only minimal location data required for delivery confirmation and operational safety:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• Periodic coarse GPS pings (30-second intervals)</Text>
          <Text style={styles.bulletPoint}>• Delivery confirmation locations (coarse accuracy)</Text>
          <Text style={styles.bulletPoint}>• Battery-optimized with adjustable frequency</Text>
        </View>
        <Text style={styles.paragraph}>
          <Text style={styles.bold}>We do NOT collect:</Text> Turn-by-turn routes, exact navigation paths, speed data, or driver behavior metrics.
        </Text>
      </PrivacySection>

      <PrivacySection icon="navigate" title="Navigation Assistance">
        <Text style={styles.complianceStatement}>
          "Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated."
        </Text>
        <Text style={styles.paragraph}>
          Our navigation features are designed to be assistive, not controlling:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• Optional map preview with suggested routes</Text>
          <Text style={styles.bulletPoint}>• "Open in Google Maps" for full navigation</Text>
          <Text style={styles.bulletPoint}>• No route deviation monitoring</Text>
          <Text style={styles.bulletPoint}>• No performance evaluation based on routes taken</Text>
        </View>
      </PrivacySection>

      <PrivacySection icon="shield-checkmark" title="Data Protection">
        <Text style={styles.paragraph}>
          We implement strict architectural separation to protect your privacy:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• Navigation data never flows to business logic</Text>
          <Text style={styles.bulletPoint}>• No route data persistence or comparison</Text>
          <Text style={styles.bulletPoint}>• Anonymous feedback collection (when provided)</Text>
          <Text style={styles.bulletPoint}>• Secure local data storage with integrity preservation</Text>
        </View>
      </PrivacySection>

      <PrivacySection icon="cube" title="Delivery Confirmation">
        <Text style={styles.paragraph}>
          For delivery confirmation, we collect only essential data:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• Timestamp of delivery</Text>
          <Text style={styles.bulletPoint}>• Coarse location for confirmation</Text>
          <Text style={styles.bulletPoint}>• Optional photo/signature/OTP (as configured)</Text>
          <Text style={styles.bulletPoint}>• Blockchain custody events for audit trail</Text>
        </View>
      </PrivacySection>

      <PrivacySection icon="chatbubble" title="Optional Feedback">
        <Text style={styles.paragraph}>
          Post-delivery feedback is completely optional and anonymous:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• One-tap feedback (road conditions, vehicle suitability)</Text>
          <Text style={styles.bulletPoint}>• No penalties for not providing feedback</Text>
          <Text style={styles.bulletPoint}>• No driver identification in feedback data</Text>
          <Text style={styles.bulletPoint}>• No free-text input to maintain privacy</Text>
        </View>
      </PrivacySection>

      <PrivacySection icon="people" title="Data Sharing">
        <Text style={styles.paragraph}>
          We do not share your personal navigation or route data with third parties. 
          Only essential operational data is shared with:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• Your logistics partner (delivery confirmations only)</Text>
          <Text style={styles.bulletPoint}>• Dispatchers (for assistance coordination)</Text>
          <Text style={styles.bulletPoint}>• Regulatory authorities (when legally required)</Text>
        </View>
      </PrivacySection>

      <PrivacySection icon="settings" title="Your Rights">
        <Text style={styles.paragraph}>
          You have full control over your data and privacy settings:
        </Text>
        <View style={styles.bulletList}>
          <Text style={styles.bulletPoint}>• Adjust location tracking frequency</Text>
          <Text style={styles.bulletPoint}>• Opt out of optional features</Text>
          <Text style={styles.bulletPoint}>• Request data deletion</Text>
          <Text style={styles.bulletPoint}>• Access your data records</Text>
        </View>
      </PrivacySection>

      <View style={styles.footer}>
        <View style={styles.contactInfo}>
          <Text style={styles.contactTitle}>Questions about privacy?</Text>
          <Text style={styles.contactText}>
            Contact your dispatcher or our privacy team for any questions about data collection and usage.
          </Text>
        </View>
        
        <View style={styles.lastUpdated}>
          <Text style={styles.lastUpdatedText}>
            Last updated: {new Date().toLocaleDateString()}
          </Text>
        </View>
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
    ...typography.h2,
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
  },
  section: {
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    padding: spacing.lg,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginLeft: spacing.sm,
  },
  sectionContent: {
    marginLeft: spacing.lg + spacing.sm,
  },
  paragraph: {
    ...typography.body,
    color: colors.textPrimary,
    lineHeight: 22,
    marginBottom: spacing.md,
  },
  complianceStatement: {
    ...typography.body,
    color: colors.primary,
    fontWeight: '600',
    backgroundColor: colors.primaryLight + '20',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
    marginBottom: spacing.md,
    lineHeight: 22,
  },
  bold: {
    fontWeight: '600',
    color: colors.textPrimary,
  },
  bulletList: {
    marginBottom: spacing.md,
  },
  bulletPoint: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: spacing.xs,
  },
  footer: {
    padding: spacing.lg,
  },
  contactInfo: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.lg,
  },
  contactTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  contactText: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  lastUpdated: {
    alignItems: 'center',
  },
  lastUpdatedText: {
    ...typography.caption,
    color: colors.textTertiary,
  },
});