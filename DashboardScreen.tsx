/**
 * Dashboard Screen
 * Main home screen showing spending overview, charts, top merchants
 */

import React, { useMemo } from 'react';
import {
  View,
  ScrollView,
  Text,
  StyleSheet,
  Dimensions,
  TouchableOpacity,
  FlatList,
} from 'react-native';
import { useThemeColors } from '../useTheme';
import { useAppState, useCurrentMonthFormatted } from '../useAppState';
import { Transaction } from '../types';

const { width } = Dimensions.get('window');

interface DashboardProps {
  monthlyTransactions: Transaction[];
  monthlySpend: number;
  monthlyIncome: number;
  topMerchants: Array<{ merchant: string; amount: number; category: string }>;
  onQuickAdd: () => void;
}

export function DashboardScreen({
  monthlyTransactions,
  monthlySpend,
  monthlyIncome,
  topMerchants,
  onQuickAdd,
}: DashboardProps) {
  const colors = useThemeColors();
  const monthlyIncomeState = useAppState((state) => state.monthlyIncome);
  const { openQuickAdd } = useAppState();
  const monthName = useCurrentMonthFormatted();

  const monthlyBudget = monthlyIncomeState || 50000;
  const savingsRate = monthlyIncomeState
    ? Math.round(((monthlyIncome - monthlySpend) / monthlyIncome) * 100)
    : 0;

  // Budget progress color
  const getProgressColor = (spent: number, budget: number) => {
    const percentage = (spent / budget) * 100;
    if (percentage >= 90) return colors.error;
    if (percentage >= 75) return colors.warning;
    return colors.success;
  };

  const progressColor = getProgressColor(monthlySpend, monthlyBudget);
  const budgetPercentage = Math.min((monthlySpend / monthlyBudget) * 100, 100);

  // 7-day sparkline data
  const getSevenDaySpends = () => {
    const spends: number[] = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const daySpend = monthlyTransactions
        .filter((t) => t.date === dateStr && t.transactionType === 'debit')
        .reduce((sum, t) => sum + t.amount, 0);
      spends.push(daySpend);
    }
    return spends;
  };

  const sevenDaySpends = useMemo(() => getSevenDaySpends(), [monthlyTransactions]);
  const maxSpend = Math.max(...sevenDaySpends, 1);

  return (
    <>
      <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
        {/* Header: Month Title */}
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.monthTitle, { color: colors.text }]}>{monthName}</Text>
        </View>

        {/* Spending Total Card */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>Total Spend</Text>
          <Text style={[styles.largeAmount, { color: colors.text }]}>
            ₹{monthlySpend.toLocaleString('en-IN')}
          </Text>

          {/* Budget Progress Bar */}
          <View style={[styles.progressContainer, { marginTop: 12 }]}>
            <View
              style={[
                styles.progressBar,
                { backgroundColor: colors.textTertiary, overflow: 'hidden' },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${budgetPercentage}%`,
                    backgroundColor: progressColor,
                  },
                ]}
              />
            </View>
            <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
              {Math.round(budgetPercentage)}% of ₹{monthlyBudget.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Income vs Expense Bar */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>Income vs Expense</Text>
          <View style={styles.barChartContainer}>
            <View style={styles.barColumn}>
              <View
                style={[
                  styles.bar,
                  {
                    height: `${Math.min((monthlyIncome / (monthlyIncome + 5000)) * 100, 100)}%`,
                    backgroundColor: colors.success,
                  },
                ]}
              />
              <Text style={[styles.barLabel, { color: colors.textSecondary }]}>Income</Text>
            </View>
            <View style={styles.barColumn}>
              <View
                style={[
                  styles.bar,
                  {
                    height: `${Math.min((monthlySpend / (monthlyIncome + 5000)) * 100, 100)}%`,
                    backgroundColor: colors.error,
                  },
                ]}
              />
              <Text style={[styles.barLabel, { color: colors.textSecondary }]}>Expense</Text>
            </View>
          </View>
          <View
            style={[
              styles.metricsRow,
              {
                borderTopColor: colors.border,
                borderTopWidth: 1,
                paddingTop: 12,
                marginTop: 12,
              },
            ]}
          >
            <View>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Savings</Text>
              <Text style={[styles.metricValue, { color: colors.success }]}>
                ₹{(monthlyIncome - monthlySpend).toLocaleString('en-IN')}
              </Text>
            </View>
            <View>
              <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Savings Rate</Text>
              <Text style={[styles.metricValue, { color: colors.success }]}>{savingsRate}%</Text>
            </View>
          </View>
        </View>

        {/* 7-Day Sparkline */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>Spend DNA (7 days)</Text>
          <View style={styles.sparklineContainer}>
            {sevenDaySpends.map((spend, idx) => (
              <View key={idx} style={styles.sparklineBar}>
                <View
                  style={[
                    styles.sparklineBarFill,
                    {
                      height: `${(spend / maxSpend) * 100}%`,
                      backgroundColor: colors.accent,
                    },
                  ]}
                />
              </View>
            ))}
          </View>
        </View>

        {/* Top 5 Merchants */}
        <View
          style={[
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>Top Merchants</Text>
          {topMerchants.slice(0, 5).map((merchant, idx) => (
            <View
              key={idx}
              style={[
                styles.merchantRow,
                {
                  borderBottomColor: colors.border,
                  borderBottomWidth: idx < topMerchants.length - 1 ? 1 : 0,
                  paddingVertical: 12,
                },
              ]}
            >
              <View>
                <Text style={[styles.merchantName, { color: colors.text }]}>
                  {merchant.merchant}
                </Text>
                <Text style={[styles.merchantCategory, { color: colors.textSecondary }]}>
                  {merchant.category}
                </Text>
              </View>
              <Text style={[styles.merchantAmount, { color: colors.text }]}>
                ₹{merchant.amount.toLocaleString('en-IN')}
              </Text>
            </View>
          ))}
        </View>

        {/* Bottom spacing for FAB */}
        <View style={{ height: 100 }} />
      </ScrollView>

      {/* FAB Button */}
      <TouchableOpacity
        style={[styles.fab, { backgroundColor: colors.accent }]}
        onPress={openQuickAdd}
      >
        <Text style={styles.fabText}>+</Text>
      </TouchableOpacity>
    </>
  );
}

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header: Month Title */}
      <View style={[styles.header, { borderBottomColor: colors.border }]}>
        <Text style={[styles.monthTitle, { color: colors.text }]}>{monthName}</Text>
      </View>

      {/* Spending Total Card */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.label, { color: colors.textSecondary }]}>Total Spend</Text>
        <Text style={[styles.largeAmount, { color: colors.text }]}>
          ₹{monthlySpend.toLocaleString('en-IN')}
        </Text>

        {/* Budget Progress Bar */}
        <View style={[styles.progressContainer, { marginTop: 12 }]}>
          <View
            style={[
              styles.progressBar,
              { backgroundColor: colors.textTertiary, overflow: 'hidden' },
            ]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${budgetPercentage}%`,
                  backgroundColor: progressColor,
                },
              ]}
            />
          </View>
          <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
            {Math.round(budgetPercentage)}% of ₹{monthlyBudget.toLocaleString('en-IN')}
          </Text>
        </View>
      </View>

      {/* Income vs Expense Bar */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.label, { color: colors.textSecondary }]}>Income vs Expense</Text>
        <View style={styles.barChartContainer}>
          <View style={styles.barColumn}>
            <View
              style={[
                styles.bar,
                {
                  height: `${Math.min((monthlyIncome / (monthlyIncome + 5000)) * 100, 100)}%`,
                  backgroundColor: colors.success,
                },
              ]}
            />
            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>Income</Text>
          </View>
          <View style={styles.barColumn}>
            <View
              style={[
                styles.bar,
                {
                  height: `${Math.min((monthlySpend / (monthlyIncome + 5000)) * 100, 100)}%`,
                  backgroundColor: colors.error,
                },
              ]}
            />
            <Text style={[styles.barLabel, { color: colors.textSecondary }]}>Expense</Text>
          </View>
        </View>
        <View
          style={[
            styles.metricsRow,
            {
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingTop: 12,
              marginTop: 12,
            },
          ]}
        >
          <View>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Savings</Text>
            <Text style={[styles.metricValue, { color: colors.success }]}>
              ₹{(monthlyIncome - monthlySpend).toLocaleString('en-IN')}
            </Text>
          </View>
          <View>
            <Text style={[styles.metricLabel, { color: colors.textSecondary }]}>Savings Rate</Text>
            <Text style={[styles.metricValue, { color: colors.success }]}>{savingsRate}%</Text>
          </View>
        </View>
      </Card>

      {/* 7-Day Sparkline */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.label, { color: colors.textSecondary }]}>Spend DNA (7 days)</Text>
        <View style={styles.sparklineContainer}>
          {sevenDaySpends.map((spend, idx) => (
            <View key={idx} style={styles.sparklineBar}>
              <View
                style={[
                  styles.sparklineBarFill,
                  {
                    height: `${(spend / maxSpend) * 100}%`,
                    backgroundColor: colors.accent,
                  },
                ]}
              />
            </View>
          ))}
        </View>
      </View>

      {/* Top 5 Merchants */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Text style={[styles.label, { color: colors.textSecondary }]}>Top Merchants</Text>
        {topMerchants.slice(0, 5).map((merchant, idx) => (
          <View
            key={idx}
            style={[
              styles.merchantRow,
              {
                borderBottomColor: colors.border,
                borderBottomWidth: idx < topMerchants.length - 1 ? 1 : 0,
                paddingVertical: 12,
              },
            ]}
          >
            <View>
              <Text style={[styles.merchantName, { color: colors.text }]}>
                {merchant.merchant}
              </Text>
              <Text style={[styles.merchantCategory, { color: colors.textSecondary }]}>
                {merchant.category}
              </Text>
            </View>
            <Text style={[styles.merchantAmount, { color: colors.text }]}>
              ₹{merchant.amount.toLocaleString('en-IN')}
            </Text>
          </View>
        ))}
      </View>

      {/* FAB Placeholder Message */}
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingBottom: 20,
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
  },
  monthTitle: {
    fontSize: 24,
    fontWeight: '600',
  },
  card: {
    marginHorizontal: 16,
    marginVertical: 12,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  largeAmount: {
    fontSize: 32,
    fontWeight: '700',
  },
  progressContainer: {
    gap: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: 12,
  },
  barChartContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 150,
    marginVertical: 12,
  },
  barColumn: {
    alignItems: 'center',
    gap: 8,
  },
  bar: {
    width: 40,
    borderRadius: 4,
    minHeight: 10,
  },
  barLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricLabel: {
    fontSize: 11,
    marginBottom: 4,
  },
  metricValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  sparklineContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    height: 80,
    marginVertical: 12,
    gap: 4,
  },
  sparklineBar: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  sparklineBarFill: {
    width: '100%',
    borderRadius: 2,
    minHeight: 2,
  },
  merchantRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchantName: {
    fontSize: 14,
    fontWeight: '500',
  },
  merchantCategory: {
    fontSize: 12,
    marginTop: 2,
  },
  merchantAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
});

// Helper component to fix card reference
const Card = View;
