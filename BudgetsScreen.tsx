/**
 * Budgets Screen
 * Budget management and tracking
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useThemeColors } from '../useTheme';
import { Budget } from '../types';
import { getAllBudgets, getMonthlyMetrics } from '../db-service';
import { useAppState } from '../useAppState';

export function BudgetsScreen() {
  const colors = useThemeColors();
  const { currentMonth } = useAppState();
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [monthlySpend, setMonthlySpend] = useState(0);

  useFocusEffect(
    React.useCallback(() => {
      loadBudgets();
    }, [currentMonth])
  );

  const loadBudgets = async () => {
    try {
      setIsLoading(true);
      const [budgetList, metrics] = await Promise.all([
        getAllBudgets(),
        getMonthlyMetrics(currentMonth),
      ]);
      setBudgets(budgetList);
      setMonthlySpend(metrics.totalSpend);
    } catch (error) {
      console.error('Failed to load budgets:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const renderBudget = ({ item }: { item: Budget }) => {
    const spent = monthlySpend; // TODO: Calculate per-category spend
    const percentage = (spent / item.amount) * 100;
    const isWarning = percentage >= 75;
    const isAlert = percentage >= 90;

    let statusColor = colors.success;
    if (isAlert) statusColor = colors.error;
    else if (isWarning) statusColor = colors.warning;

    return (
      <TouchableOpacity
        style={[
          styles.budgetCard,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
      >
        <View style={styles.budgetHeader}>
          <Text style={[styles.budgetName, { color: colors.text }]}>{item.category}</Text>
          <Text style={[styles.budgetAmount, { color: colors.text }]}>
            ₹{item.amount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={styles.progressContainer}>
          <View
            style={[styles.progressBar, { backgroundColor: colors.textTertiary }]}
          >
            <View
              style={[
                styles.progressFill,
                {
                  width: `${Math.min(percentage, 100)}%`,
                  backgroundColor: statusColor,
                },
              ]}
            />
          </View>
          <Text style={[styles.progressLabel, { color: colors.textSecondary }]}>
            ₹0 / ₹{item.amount.toLocaleString('en-IN')} • {Math.round(percentage)}%
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={budgets}
        renderItem={renderBudget}
        keyExtractor={(item) => item.category}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No budgets set. Tap + to create one.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  list: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 12,
  },
  budgetCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
  },
  budgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  budgetName: {
    fontSize: 16,
    fontWeight: '600',
  },
  budgetAmount: {
    fontSize: 14,
    fontWeight: '500',
  },
  progressContainer: {
    gap: 8,
  },
  progressBar: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabel: {
    fontSize: 12,
  },
  emptyContainer: {
    marginTop: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
  },
});
