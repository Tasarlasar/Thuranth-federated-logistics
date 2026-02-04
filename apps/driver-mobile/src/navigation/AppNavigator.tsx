import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../providers/AuthProvider';
import { colors } from '../theme';

// Screens
import { LoginScreen } from '../screens/LoginScreen';
import { PrivacyConsentScreen } from '../screens/PrivacyConsentScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { AssistanceRequestScreen } from '../screens/AssistanceRequestScreen';
import { NavigationAssistantScreen } from '../screens/NavigationAssistantScreen';
import { DeliveryConfirmationScreen } from '../screens/DeliveryConfirmationScreen';
import { FeedbackScreen } from '../screens/FeedbackScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';

export type RootStackParamList = {
  Login: undefined;
  PrivacyConsent: undefined;
  MainTabs: undefined;
  AssistanceRequest: {
    requestId: string;
  };
  NavigationAssistant: {
    requestId: string;
    destination: {
      address: string;
      latitude: number;
      longitude: number;
    };
  };
  DeliveryConfirmation: {
    parcelId: string;
    requestId?: string;
  };
  Feedback: {
    parcelId?: string;
  };
  Privacy: undefined;
};

export type TabParamList = {
  Home: undefined;
  Settings: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ focused, color, size }) => {
          let iconName: keyof typeof Ionicons.glyphMap;

          if (route.name === 'Home') {
            iconName = focused ? 'home' : 'home-outline';
          } else if (route.name === 'Settings') {
            iconName = focused ? 'settings' : 'settings-outline';
          } else {
            iconName = 'help-outline';
          }

          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Home" 
        component={HomeScreen}
        options={{ title: 'Home' }}
      />
      <Tab.Screen 
        name="Settings" 
        component={SettingsScreen}
        options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
}

export function AppNavigator() {
  const { isAuthenticated, hasCompletedOnboarding, isLoading } = useAuth();

  if (isLoading) {
    return null; // Or a loading screen
  }

  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
        headerTintColor: colors.textPrimary,
        headerTitleStyle: {
          fontWeight: '600',
        },
      }}
    >
      {!isAuthenticated ? (
        <Stack.Screen 
          name="Login" 
          component={LoginScreen}
          options={{ headerShown: false }}
        />
      ) : !hasCompletedOnboarding ? (
        <Stack.Screen 
          name="PrivacyConsent" 
          component={PrivacyConsentScreen}
          options={{ headerShown: false }}
        />
      ) : (
        <>
          <Stack.Screen 
            name="MainTabs" 
            component={MainTabs}
            options={{ headerShown: false }}
          />
          <Stack.Screen 
            name="AssistanceRequest" 
            component={AssistanceRequestScreen}
            options={{ 
              title: 'Assistance Request',
              presentation: 'modal',
            }}
          />
          <Stack.Screen 
            name="NavigationAssistant" 
            component={NavigationAssistantScreen}
            options={{ title: 'Navigation Assistant' }}
          />
          <Stack.Screen 
            name="DeliveryConfirmation" 
            component={DeliveryConfirmationScreen}
            options={{ title: 'Delivery Confirmation' }}
          />
          <Stack.Screen 
            name="Feedback" 
            component={FeedbackScreen}
            options={{ title: 'Feedback' }}
          />
          <Stack.Screen 
            name="Privacy" 
            component={PrivacyScreen}
            options={{ title: 'Privacy Policy' }}
          />
        </>
      )}
    </Stack.Navigator>
  );
}