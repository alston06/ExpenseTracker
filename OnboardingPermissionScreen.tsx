/**
 * Onboarding Permission Screen
 * Step 1: Request SMS permission and explain why
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { useThemeColors } from '../useTheme';

interface PermissionScreenProps {
  onGrantPermission: () => void;
  onSkip: () => void;
  isLoading?: boolean;
}

export function OnboardingPermissionScreen({
  onGrantPermission,
  onSkip,
  isLoading = false,
}: PermissionScreenProps) {
  const colors = useThemeColors();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: colors.accentLight }]}>
          <Text style={styles.icon}>📱</Text>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>
          Auto-Track Bank Transactions
        </Text>

        {/* Description */}
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          FinTrack reads your bank SMS messages to automatically categorize and track your spending.
        </Text>

        {/* Benefits List */}
        <View style={styles.benefitsList}>
          <BenefitItem
            icon="⚡"
            title="Instant Updates"
            description="New transactions appear instantly"
            colors={colors}
          />
          <BenefitItem
            icon="🎯"
            title="Auto-Categorized"
            description="Spending organized automatically"
            colors={colors}
          />
          <BenefitItem
            icon="🔒"
            title="100% Private"
            description="Data never leaves your phone"
            colors={colors}
          />
        </View>

        {/* Permission Info */}
        <View
          style={[
            styles.permissionInfo,
            { backgroundColor: colors.surfaceHigh, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.infoTitle, { color: colors.text }]}>SMS Permission</Text>
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            • FinTrack will only read bank SMS messages
            {'\n'}• Your personal messages remain private
            {'\n'}• You can revoke permission anytime in Settings
          </Text>
        </View>
      </View>

      {/* Buttons */}
      <View style={[styles.footer, { borderTopColor: colors.border }]}>
        <TouchableOpacity
          style={[
            styles.skipButton,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          onPress={onSkip}
          disabled={isLoading}
        >
          <Text style={[styles.skipButtonText, { color: colors.text }]}>Skip for Now</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.grantButton, { backgroundColor: colors.accent }]}
          onPress={onGrantPermission}
          disabled={isLoading}
        >
          <Text style={[styles.grantButtonText, { color: '#FFFFFF' }]}>
            {isLoading ? 'Requesting...' : 'Grant Permission'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

interface BenefitItemProps {
  icon: string;
  title: string;
  description: string;
  colors: any;
}

function BenefitItem({ icon, title, description, colors }: BenefitItemProps) {
  return (
    <View style={styles.benefitItem}>
      <Text style={styles.benefitIcon}>{icon}</Text>
      <View style={styles.benefitText}>
        <Text style={[styles.benefitTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[styles.benefitDescription, { color: colors.textSecondary }]}>
          {description}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 60,
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    alignSelf: 'center',
    marginBottom: 32,
  },
  icon: {
    fontSize: 56,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 12,
  },
  description: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  benefitsList: {
    gap: 16,
    marginBottom: 32,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  benefitIcon: {
    fontSize: 24,
    width: 32,
  },
  benefitText: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  permissionInfo: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  infoText: {
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 20,
    borderTopWidth: 1,
    gap: 12,
  },
  skipButton: {
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  skipButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  grantButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  grantButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
