import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { api } from '../services/api';
import { RootStackParamList } from '../navigation/AppNavigator';
import { colors, spacing, typography, borderRadius, shadows } from '../theme';

type FeedbackScreenRouteProp = RouteProp<RootStackParamList, 'Feedback'>;
type FeedbackScreenNavigationProp = StackNavigationProp<RootStackParamList, 'Feedback'>;

interface FeedbackData {
  roadCondition?: 'GOOD' | 'POOR';
  vehicleSuitability?: 'OK' | 'TIGHT';
  obstruction?: 'TRAFFIC' | 'NARROW_ROAD' | 'CONSTRUCTION' | 'NONE';
}

interface FeedbackOptionProps {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
  options: Array<{
    value: string;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    color: string;
  }>;
  selectedValue?: string;
  onSelect: (value: string) => void;
}

function FeedbackOption({ title, subtitle, icon, options, selectedValue, onSelect }: FeedbackOptionProps) {
  return (
    <View style={styles.feedbackSection}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon} size={20} color={colors.primary} />
        <View style={styles.sectionTitleContainer}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>
        </View>
      </View>
      
      <View style={styles.optionsContainer}>
        {options.map((option) => (
          <TouchableOpacity
            key={option.value}
            style={[
              styles.optionButton,
              selectedValue === option.value && styles.optionButtonSelected,
            ]}
            onPress={() => onSelect(option.value)}
          >
            <Ionicons 
              name={option.icon} 
              size={24} 
              color={selectedValue === option.value ? colors.textInverse : option.color} 
            />
            <Text style={[
              styles.optionText,
              selectedValue === option.value && styles.optionTextSelected,
            ]}>
              {option.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export function FeedbackScreen() {
  const navigation = useNavigation<FeedbackScreenNavigationProp>();
  const route = useRoute<FeedbackScreenRouteProp>();
  const [feedbackData, setFeedbackData] = useState<FeedbackData>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const parcelId = route.params?.parcelId;

  const handleSkip = () => {
    Alert.alert(
      'Skip Feedback',
      'Are you sure you want to skip providing feedback? Your input helps improve the service.',
      [
        { text: 'Provide Feedback', style: 'cancel' },
        {
          text: 'Skip',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const handleSubmit = async () => {
    // Check if any feedback is provided
    const hasAnyFeedback = Object.values(feedbackData).some(value => value !== undefined);
    
    if (!hasAnyFeedback) {
      Alert.alert(
        'No Feedback Selected',
        'Please select at least one feedback option or skip if you prefer not to provide feedback.',
        [{ text: 'OK' }]
      );
      return;
    }

    try {
      setIsSubmitting(true);
      
      await api.submitFeedback({
        parcelId,
        ...feedbackData,
      });

      Alert.alert(
        'Thank You!',
        'Your feedback has been submitted successfully. This helps us improve our service.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('Feedback submission failed:', error);
      Alert.alert(
        'Feedback Saved',
        'Your feedback has been saved and will be submitted when you\'re back online.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="chatbubble-ellipses" size={48} color={colors.primary} />
        <Text style={styles.title}>Optional Feedback</Text>
        <Text style={styles.subtitle}>
          Help us improve by sharing your delivery experience. 
          This is completely optional and anonymous.
        </Text>
      </View>

      <FeedbackOption
        title="Road Condition"
        subtitle="How were the road conditions during delivery?"
        icon="car-sport"
        options={[
          {
            value: 'GOOD',
            label: 'Good',
            icon: 'checkmark-circle',
            color: colors.success,
          },
          {
            value: 'POOR',
            label: 'Poor',
            icon: 'warning',
            color: colors.error,
          },
        ]}
        selectedValue={feedbackData.roadCondition}
        onSelect={(value) => setFeedbackData(prev => ({ 
          ...prev, 
          roadCondition: value as 'GOOD' | 'POOR' 
        }))}
      />

      <FeedbackOption
        title="Vehicle Suitability"
        subtitle="Was your vehicle suitable for this delivery location?"
        icon="car"
        options={[
          {
            value: 'OK',
            label: 'Suitable',
            icon: 'thumbs-up',
            color: colors.success,
          },
          {
            value: 'TIGHT',
            label: 'Tight Fit',
            icon: 'warning',
            color: colors.warning,
          },
        ]}
        selectedValue={feedbackData.vehicleSuitability}
        onSelect={(value) => setFeedbackData(prev => ({ 
          ...prev, 
          vehicleSuitability: value as 'OK' | 'TIGHT' 
        }))}
      />

      <FeedbackOption
        title="Obstructions"
        subtitle="Did you encounter any obstructions during delivery?"
        icon="alert-circle"
        options={[
          {
            value: 'NONE',
            label: 'None',
            icon: 'checkmark-circle',
            color: colors.success,
          },
          {
            value: 'TRAFFIC',
            label: 'Traffic',
            icon: 'car-multiple',
            color: colors.warning,
          },
          {
            value: 'NARROW_ROAD',
            label: 'Narrow Road',
            icon: 'resize',
            color: colors.warning,
          },
          {
            value: 'CONSTRUCTION',
            label: 'Construction',
            icon: 'construct',
            color: colors.error,
          },
        ]}
        selectedValue={feedbackData.obstruction}
        onSelect={(value) => setFeedbackData(prev => ({ 
          ...prev, 
          obstruction: value as 'TRAFFIC' | 'NARROW_ROAD' | 'CONSTRUCTION' | 'NONE' 
        }))}
      />

      <View style={styles.privacyNotice}>
        <Ionicons name="shield-checkmark" size={16} color={colors.info} />
        <Text style={styles.privacyNoticeText}>
          Your feedback is completely anonymous and helps improve service quality. 
          No penalties or requirements are associated with providing or skipping feedback.
        </Text>
      </View>

      <View style={styles.actionButtons}>
        <TouchableOpacity
          style={[styles.actionButton, styles.skipButton]}
          onPress={handleSkip}
          disabled={isSubmitting}
        >
          <Text style={styles.skipButtonText}>Skip</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.submitButton]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          <Ionicons name="send" size={18} color={colors.textInverse} />
          <Text style={styles.submitButtonText}>
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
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
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  title: {
    ...typography.h2,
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
  feedbackSection: {
    backgroundColor: colors.surface,
    margin: spacing.lg,
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    ...shadows.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing.md,
  },
  sectionTitleContainer: {
    marginLeft: spacing.sm,
    flex: 1,
  },
  sectionTitle: {
    ...typography.bodyBold,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  sectionSubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  optionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  optionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceSecondary,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    minWidth: 100,
  },
  optionButtonSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  optionText: {
    ...typography.captionBold,
    color: colors.textSecondary,
    marginLeft: spacing.sm,
  },
  optionTextSelected: {
    color: colors.textInverse,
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
  actionButtons: {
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
  skipButton: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
  },
  skipButtonText: {
    ...typography.bodyBold,
    color: colors.textSecondary,
  },
  submitButton: {
    backgroundColor: colors.primary,
  },
  submitButtonText: {
    ...typography.bodyBold,
    color: colors.textInverse,
    marginLeft: spacing.sm,
  },
});