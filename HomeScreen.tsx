/**
 * Home Screen (Dashboard)
 * Main dashboard showing spending overview
 */

import React, { useEffect, useState } from 'react';
import {
  View,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useThemeColors } from '../useTheme';
import { useAppState } from '../useAppState';
import { DashboardScreen } from '../DashboardScreen';
import { QuickAddModal } from '../QuickAddModal';
import { Transaction } from '../types';
import {
  getMonthlyMetrics,
  getTopMerchants,
  getMonthlyTransactions,
} from '../db-service';
import { runBudgetChecks } from '../budget-engine';

export function HomeScreen() {
  const colors = useThemeColors();
  const {
    currentMonth,
    monthlyIncome,
    isQuickAddOpen,
    openQuickAdd,
    closeQuickAdd,
    triggerTransactionRefresh,
    transactionRefreshTrigger,
  } = useAppState();

  const [isLoading, setIsLoading] = useState(true);
  const [monthlyTransactions, setMonthlyTransactions] = useState<Transaction[]>([]);
  const [monthlySpend, setMonthlySpend] = useState(0);
  const [monthlyIncomeValue, setMonthlyIncomeValue] = useState(0);
  const [topMerchants, setTopMerchants] = useState<
    Array<{ merchant: string; amount: number; category: string }>
  >([]);

  // Reload data when screen comes into focus or when a refresh is triggered
  useFocusEffect(
    React.useCallback(() => {
      loadDashboardData();
    }, [currentMonth, transactionRefreshTrigger])
  );

  const loadDashboardData = async () => {
    try {
      setIsLoading(true);

      // Load all data in parallel
      const [metrics, merchants, transactions] = await Promise.all([
        getMonthlyMetrics(currentMonth),
        getTopMerchants(currentMonth, 5),
        getMonthlyTransactions(currentMonth),
      ]);

      setMonthlySpend(metrics.totalSpend);
      setMonthlyIncomeValue(metrics.totalIncome || monthlyIncome);
      setTopMerchants(merchants);
      setMonthlyTransactions(transactions);

      // Run budget checks (non-blocking)
      try {
        await runBudgetChecks(currentMonth);
      } catch (e) {
        console.warn('Budget checks failed', e);
      }
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAdd = () => {
    openQuickAdd();
  };

  const handleQuickAddSaved = (transaction: Partial<Transaction>) => {
    // Trigger global refresh and reload dashboard data
    try {
      triggerTransactionRefresh();
      // reload immediately for snappy UI
      loadDashboardData();
    } catch (e) {
      console.warn('Failed to refresh after quick add', e);
    }
  };

  if (isLoading) {
    return (
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.background,
            justifyContent: 'center',
            alignItems: 'center',
          },
        ]}
      >
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <DashboardScreen
        monthlyTransactions={monthlyTransactions}
        monthlySpend={monthlySpend}
        monthlyIncome={monthlyIncomeValue || monthlyIncome || 50000}
        topMerchants={topMerchants}
        onQuickAdd={handleQuickAdd}
      />

      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={closeQuickAdd}
        onSave={handleQuickAddSaved}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
});

