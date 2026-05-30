/**
 * Onboarding Budget Screen
 * Step 3: Set initial monthly budget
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

interface BudgetScreenProps {
  monthlyIncome: number;
  onFinish: (budget: number) => void;
  onSkip: () => void;
  isLoading?: boolean;
}

export function OnboardingBudgetScreen({
  monthlyIncome,
  onFinish,
  onSkip,
  isLoading = false,
}: BudgetScreenProps) {
  const colors = useThemeColors();
  const [budget, setBudget] = useState('');
  const [selectedPercentage, setSelectedPercentage] = useState<number | null>(null);

  const calculateBudgetFromPercentage = (percentage: number) => {
    return Math.round(monthlyIncome * (percentage / 100));
  };

  const presetPercentages = [50, 60, 70, 80, 90];

  const handlePercentageSelect = (percentage: number) => {
    setSelectedPercentage(percentage);
    setBudget('');
  };

  const handleFinish = () => {
    const budgetValue = selectedPercentage
      ? calculateBudgetFromPercentage(selectedPercentage)
      : parseInt(budget) || 0;
    if (budgetValue > 0) {
      onFinish(budgetValue);
    }
  };

  const finalBudget = selectedPercentage
    ? calculateBudgetFromPercentage(selectedPercentage)
    : parseInt(budget) || 0;

  const savingsAmount = monthlyIncome - finalBudget;
  const savingsPercentage = monthlyIncome > 0 ? ((savingsAmount / monthlyIncome) * 100).toFixed(0) : 0;

  const isValid = finalBudget > 0 && finalBudget <= monthlyIncome;

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: colors.accentLight }]}>
          <Text style={styles.icon}>📊</Text>
        </View>

        {/* Title */}
        <Text style={[styles.title, { color: colors.text }]}>Monthly Budget</Text>

        {/* Description */}
        <Text style={[styles.description, { color: colors.textSecondary }]}>
          Set a monthly spending limit. We'll alert you at 50%, 75%, and 90% so you stay in control.
        </Text>

        {/* Income Summary */}
        <View
          style={[
            styles.incomeSummary,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>
              Monthly Income
            </Text>
            <Text style={[styles.summaryAmount, { color: colors.text }]}>
              ₹{monthlyIncome.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Quick Percentage Select */}
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Budget as % of Income
        </Text>
        <View style={styles.percentageGrid}>
          {presetPercentages.map((percentage) => (
            <TouchableOpacity
              key={percentage}
              style={[
                styles.percentageButton,
                {
                  backgroundColor:
                    selectedPercentage === percentage ? colors.accent : colors.surface,
                  borderColor:
                    selectedPercentage === percentage ? colors.accent : colors.border,
                  borderWidth: 2,
                },
              ]}
              onPress={() => handlePercentageSelect(percentage)}
            >
              <Text
                style={[
                  styles.percentageButtonText,
                  {
                    color: selectedPercentage === percentage ? '#FFFFFF' : colors.text,
                    fontWeight: selectedPercentage === percentage ? '700' : '600',
                  },
                ]}
              >
                {percentage}%
              </Text>
              <Text
                style={[
                  styles.percentageSubtext,
                  {
                    color: selectedPercentage === percentage ? '#FFFFFF' : colors.textSecondary,
                    fontSize: 11,
                  },
                ]}
              >
                ₹{(calculateBudgetFromPercentage(percentage) / 1000).toFixed(0)}k
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Custom Input */}
        <Text style={[styles.sectionTitle, { color: colors.text, marginTop: 20 }]}>
          Or Enter Custom Budget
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
            placeholder="Enter budget"
            placeholderTextColor={colors.textTertiary}
            keyboardType="numeric"
            value={budget}
            onChangeText={(value) => {
              setBudget(value);
              setSelectedPercentage(null);
            }}
          />
        </View>

        {/* Savings Preview */}
        {isValid && (
          <View
            style={[
              styles.savingsPreview,
              { backgroundColor: colors.accentLight, borderColor: colors.accent },
            ]}
          >
            <View style={styles.previewRow}>
              <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>
                Monthly Savings
              </Text>
              <Text style={[styles.previewAmount, { color: colors.success }]}>
                ₹{savingsAmount.toLocaleString('en-IN')}
              </Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={[styles.previewLabel, { color: colors.textSecondary }]}>
                Savings Rate
              </Text>
              <Text style={[styles.previewAmount, { color: colors.success }]}>
                {savingsPercentage}%
              </Text>
            </View>
          </View>
        )}

        {/* Info */}
        <View
          style={[
            styles.info,
            { backgroundColor: colors.surfaceHigh, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.infoText, { color: colors.textSecondary }]}>
            💡 You can set category-specific budgets later. This is your overall monthly limit.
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
            styles.finishButton,
            {
              backgroundColor: isValid ? colors.accent : colors.textTertiary,
              opacity: isValid ? 1 : 0.5,
            },
          ]}
          onPress={handleFinish}
          disabled={!isValid || isLoading}
        >
          <Text style={[styles.finishButtonText, { color: '#FFFFFF' }]}>
            {isLoading ? 'Setting up...' : 'Start Tracking'}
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
    marginBottom: 24,
  },
  incomeSummary: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 32,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 4,
  },
  summaryAmount: {
    fontSize: 24,
    fontWeight: '700',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  percentageGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  percentageButton: {
    flex: 1,
    minWidth: '28%',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  percentageButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  percentageSubtext: {
    marginTop: 4,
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
  savingsPreview: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 20,
  },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  previewLabel: {
    fontSize: 14,
  },
  previewAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  info: {
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
  },
  infoText: {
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
  finishButton: {
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  finishButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
