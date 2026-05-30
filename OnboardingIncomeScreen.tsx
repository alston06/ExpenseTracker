/**
 * Onboarding Income Screen
 * Step 2: Set monthly income for budget calculations
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
} from 'react-native';
import { useThemeColors } from '../useTheme';

interface IncomeScreenProps {
  onContinue: (income: number) => void;
  onSkip: () => void;
  isLoading?: boolean;
}

export function OnboardingIncomeScreen({
  onContinue,
  onSkip,
  isLoading = false,
}: IncomeScreenProps) {
  const colors = useThemeColors();
  const [income, setIncome] = useState('');
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  const presetIncomes = [30000, 50000, 75000, 100000, 150000];

  const handleContinue = () => {
    const incomeValue = selectedOption ? parseInt(selectedOption) : parseInt(income) || 0;
    if (incomeValue > 0) {
      onContinue(incomeValue);
    }
  };

  const isValid = selectedOption || (income && parseInt(income) > 0);

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: colors.accentLight }]}>
          <Text style={styles.icon}>💰</Text>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>Monthly Income</Text>

        {/* Description */}
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Set your approximate monthly income so we can calculate your savings rate and alert you when spending gets too high.
        </Text>

        {/* Preset Options */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Quick Select</Text>
        <View style={styles.presetGrid}>
          {presetIncomes.map((amt) => (
            <TouchableOpacity
              key={amt}
              style={[
                styles.presetButton,
                {
                  backgroundColor:
                    selectedOption === String(amt) ? colors.accent : colors.surface,
                  borderColor:
                    selectedOption === String(amt) ? colors.accent : colors.border,
                  borderWidth: 2,
                },
              ]}
              onPress={() => {
                setSelectedOption(String(amt));
                setIncome('');
              }}
            >
              <Text
                style={[
                  styles.presetButtonText,
                  {
                    color: selectedOption === String(amt) ? '#FFFFFF' : colors.text,
                    fontWeight: selectedOption === String(amt) ? '700' : '600',
                  },
                ]}
              >
                ₹{(amt / 1000).toFixed(0)}k
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Custom Input */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 20 }]}>
          Or Enter Custom Amount
        </Text>
        <View
          style={[
            styles.inputContainer,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.currencySymbol, { color: colors.textSecondary }]}>₹</Text>
          <TextInput
            style={[
              styles.input,
              {
                color: colors.text,
              },
            ]}
            placeholder="Enter amount"
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
            value={income}
            onChangeText={(value) => {
              setIncome(value);
              setSelectedOption(null);
            }}
          />
        </View>

        {/* Note */}
        <View
          style={[
            styles.note,
            { backgroundColor: colors.surfaceHigh, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.noteText, { color: colors.textSecondary }]}>
            💡 This helps us personalize your spending insights and budget alerts. You can update this anytime.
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
          <Text style={[styles.skipButtonText, { color: colors.text }]}>Skip</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.continueButton,
            {
              backgroundColor: isValid ? colors.accent : colors.textTertiary,
              opacity: isValid ? 1 : 0.5,
            },
          ]}
          onPress={handleContinue}
          disabled={!isValid || isLoading}
        >
          <Text style={[styles.continueButtonText, { color: '#FFFFFF' }]}>
            {isLoading ? 'Setting...' : 'Continue'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  presetButton: {
    flex: 1,
    minWidth: '30%',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  presetButtonText: {
    fontSize: 14,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    marginRight: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  note: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  noteText: {
    fontSize: 13,
    lineHeight: 20,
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
  continueButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  continueButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
