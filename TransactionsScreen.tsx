/**
 * Transactions Screen
 * List of all transactions with filtering and editing
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useThemeColors } from '../useTheme';
import { useAppState } from '../useAppState';
import { Transaction } from '../types';
import { getAllTransactions, deleteTransaction } from '../db-service';

export function TransactionsScreen() {
  const colors = useThemeColors();
  const { selectedCategory, selectedBank, dateRange, transactionRefreshTrigger } = useAppState();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useFocusEffect(
    React.useCallback(() => {
      loadTransactions();
    }, [selectedCategory, selectedBank, dateRange, transactionRefreshTrigger])
  );

  const loadTransactions = async () => {
    try {
      setIsLoading(true);
      const data = await getAllTransactions({
        category: selectedCategory || undefined,
        bank: selectedBank || undefined,
        startDate: dateRange?.start,
        endDate: dateRange?.end,
      });
      setTransactions(data);
    } catch (error) {
      console.error('Failed to load transactions:', error);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleDelete = async (transactionId: string) => {
    Alert.alert('Delete Transaction', 'Are you sure? This action cannot be undone.', [
      { text: 'Cancel', onPress: () => {} },
      {
        text: 'Delete',
        onPress: async () => {
          try {
            await deleteTransaction(transactionId);
            setTransactions((prev) => prev.filter((t) => t.id !== transactionId));
          } catch (error) {
            console.error('Failed to delete transaction:', error);
            Alert.alert('Error', 'Failed to delete transaction');
          }
        },
        style: 'destructive',
      },
    ]);
  };

  const renderTransaction = ({ item }: { item: Transaction }) => (
    <TouchableOpacity
      style={[
        styles.transactionRow,
        {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={styles.transactionContent}>
        <View style={styles.transactionHeader}>
          <Text style={[styles.merchantName, { color: colors.text }]} numberOfLines={1}>
            {item.merchant}
          </Text>
          <Text
            style={[
              styles.amount,
              {
                color: item.transactionType === 'credit' ? colors.success : colors.error,
              },
            ]}
          >
            {item.transactionType === 'credit' ? '+' : '-'}₹{item.amount.toLocaleString('en-IN')}
          </Text>
        </View>
        <View style={styles.transactionFooter}>
          <Text style={[styles.category, { color: colors.textSecondary }]}>
            {item.category}
          </Text>
          <Text style={[styles.date, { color: colors.textTertiary }]}>{item.date}</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  if (isLoading && transactions.length === 0) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <ActivityIndicator size="large" color={colors.accent} style={{ marginTop: 40 }} />
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={transactions}
        renderItem={renderTransaction}
        keyExtractor={(item) => item.id}
        scrollEnabled={true}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              loadTransactions();
            }}
          />
        }
        ListEmptyComponent={
          <View
            style={[
              styles.emptyContainer,
              { backgroundColor: colors.surface, marginTop: 40 },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No transactions found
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
  transactionRow: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  transactionContent: {
    gap: 8,
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  merchantName: {
    fontSize: 16,
    fontWeight: '500',
    flex: 1,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
    marginLeft: 8,
  },
  transactionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  category: {
    fontSize: 12,
    fontWeight: '500',
  },
  date: {
    fontSize: 12,
  },
  emptyContainer: {
    padding: 32,
    borderRadius: 12,
    marginHorizontal: 16,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    fontWeight: '500',
  },
});
