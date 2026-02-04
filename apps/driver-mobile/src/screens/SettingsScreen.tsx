import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { useAuth } from '../hooks/useAuth';
import { useLocation } from '../hooks/useLocation';
import { useNotifications } from '../providers/NotificationProvider';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors, spacing, typography, borderRadius } from '../theme';

type SettingsScreenNavigationProp = StackNavigationProp<RootStackParamList>;

interface SettingItemProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  onPress?: () => void;
  rightElement?: React.ReactNode;
  showChevron?: boolean;
}

function SettingItem({ icon, title, subtitle, onPress, rightElement, showChevron = true }: SettingItemProps) {
  return (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingItemLeft}>
        <Ionicons name={icon} size={24} color={colors.primary} />
        <View style={styles.settingItemText}>
          <Text style={styles.settingItemTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingItemSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      <View style={styles.settingItemRight}>
        {rightElement}
        {showChevron && onPress && (
          <Ionicons name="chevron-forward" size={20} color={colors.textTertiary} />
        )}
      </View>
    </TouchableOpacity>
  );
}

export function SettingsScreen() {
  const navigation = useNavigation<SettingsScreenNavigationProp>();
  const { user, logout } = useAuth();
  const { hasPermission: hasLocationPermission, requestPermission: requestLocationPermission } = useLocation();
  const { hasPermission: hasNotificationPermission, requestPermission: requestNotificationPermission } = useNotifications();

  const handleLogout = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: logout,
        },
      ]
    );
  };

  const handleLocationPermissionToggle = async (enabled: boolean) => {
    if (enabled && !hasLocationPermission) {
      const granted = await requestLocationPermission();
      if (!granted) {
        Alert.alert(
          'Location Permission Required',
          'Location access is required for delivery confirmation and operational safety. Please enable it in your device settings.',
          [{ text: 'OK' }]
        );
      }
    }
  };

  const handleNotificationPermissionToggle = async (enabled: boolean) => {
    if (enabled && !hasNotificationPermission) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        Alert.alert(
          'Notification Permission Required',
          'Notifications are required to receive assistance requests. Please enable them in your device settings.',
          [{ text: 'OK' }]
        );
      }
    }
  };

  const handlePrivacyPress = () => {
    navigation.navigate('Privacy');
  };

  const handleSupportPress = () => {
    Alert.alert(
      'Support',
      'For support, please contact your dispatcher or call the support hotline.',
      [{ text: 'OK' }]
    );
  };

  return (
    <ScrollView style={styles.container}>
      {/* User Profile Section */}
      <View style={styles.section}>
        <View style={styles.profileHeader}>
          <View style={styles.profileAvatar}>
            <Ionicons name="person" size={32} color={colors.primary} />
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={styles.profileEmail}>{user?.email}</Text>
            <Text style={styles.profileId}>Driver ID: {user?.driverId}</Text>
          </View>
        </View>
      </View>

      {/* Permissions Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Permissions</Text>
        
        <SettingItem
          icon="location"
          title="Location Services"
          subtitle="Required for delivery confirmation and operational safety"
          rightElement={
            <Switch
              value={hasLocationPermission}
              onValueChange={handleLocationPermissionToggle}
              trackColor={{ false: colors.borderLight, true: colors.primaryLight }}
              thumbColor={hasLocationPermission ? colors.primary : colors.textTertiary}
            />
          }
          showChevron={false}
        />

        <SettingItem
          icon="notifications"
          title="Push Notifications"
          subtitle="Receive assistance requests and important updates"
          rightElement={
            <Switch
              value={hasNotificationPermission}
              onValueChange={handleNotificationPermissionToggle}
              trackColor={{ false: colors.borderLight, true: colors.primaryLight }}
              thumbColor={hasNotificationPermission ? colors.primary : colors.textTertiary}
            />
          }
          showChevron={false}
        />
      </View>

      {/* Privacy & Data Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Privacy & Data</Text>
        
        <SettingItem
          icon="shield-checkmark"
          title="Privacy Policy"
          subtitle="Learn about our privacy-first approach"
          onPress={handlePrivacyPress}
        />

        <View style={styles.privacyStatement}>
          <Ionicons name="information-circle" size={20} color={colors.info} />
          <Text style={styles.privacyStatementText}>
            Navigation assistance is provided for convenience only. Route choice remains entirely with the driver and is never evaluated.
          </Text>
        </View>
      </View>

      {/* Support Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Support</Text>
        
        <SettingItem
          icon="help-circle"
          title="Help & Support"
          subtitle="Get help with the app or report issues"
          onPress={handleSupportPress}
        />

        <SettingItem
          icon="call"
          title="Emergency Contact"
          subtitle="Contact dispatcher for urgent assistance"
          onPress={() => {
            // TODO: Implement emergency contact functionality
            Alert.alert('Emergency Contact', 'This feature will be available soon.');
          }}
        />
      </View>

      {/* Account Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account</Text>
        
        <SettingItem
          icon="log-out"
          title="Sign Out"
          subtitle="Sign out of your account"
          onPress={handleLogout}
          showChevron={false}
        />
      </View>

      {/* App Info */}
      <View style={styles.appInfo}>
        <Text style={styles.appInfoText}>Thuranth Driver v1.0.0</Text>
        <Text style={styles.appInfoSubtext}>
          Built with privacy and driver autonomy in mind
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
  section: {
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
  },
  sectionTitle: {
    ...typography.captionBold,
    color: colors.textSecondary,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
    paddingBottom: spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.lg,
  },
  profileAvatar: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  profileEmail: {
    ...typography.body,
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  profileId: {
    ...typography.caption,
    color: colors.textTertiary,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.borderLight,
  },
  settingItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingItemText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  settingItemTitle: {
    ...typography.body,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  settingItemSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
  },
  settingItemRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  privacyStatement: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    backgroundColor: colors.surfaceSecondary,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: borderRadius.md,
  },
  privacyStatementText: {
    ...typography.caption,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
    flex: 1,
    lineHeight: 18,
  },
  appInfo: {
    alignItems: 'center',
    padding: spacing.lg,
    marginBottom: spacing.xl,
  },
  appInfoText: {
    ...typography.caption,
    color: colors.textTertiary,
    marginBottom: spacing.xs,
  },
  appInfoSubtext: {
    ...typography.small,
    color: colors.textTertiary,
    textAlign: 'center',
  },
});