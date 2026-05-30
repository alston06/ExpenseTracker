/**
 * Quick Add Manual Entry Modal
 * Bottom sheet for quickly adding transactions manually
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  FlatList,
  Alert,
  Keyboard,
  Platform,
} from 'react-native';
import { useThemeColors } from '../useTheme';
import { MOOD_EMOJIS } from '../theme';
import { Transaction } from '../types';
import { insertTransaction, getAllTransactions } from '../db-service';

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (transaction: Partial<Transaction>) => void;
}

export function QuickAddModal({ isOpen, onClose, onSave }: QuickAddModalProps) {
  const colors = useThemeColors();
  const [amount, setAmount] = useState('');
  const [merchant, setMerchant] = useState('');
  const [category, setCategory] = useState('Food');
  const [selectedMoodEmoji, setSelectedMoodEmoji] = useState('😊');
  const [notes, setNotes] = useState('');
  const [merchantSuggestions, setMerchantSuggestions] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const categories = [
    'Food',
    'Travel',
    'Shopping',
    'Entertainment',
    'Utilities',
    'Healthcare',
    'Uncategorized',
  ];

  const transactionTypes = [
    { label: 'Debit', value: 'debit' },
    { label: 'Credit', value: 'credit' },
    { label: 'Transfer', value: 'transfer' },
    { label: 'ATM', value: 'atm' },
  ];

  const [transactionType, setTransactionType] = useState<string>('debit');

  useEffect(() => {
    if (merchant.length > 0) {
      fetchMerchantSuggestions(merchant);
    } else {
      setMerchantSuggestions([]);
    }
  }, [merchant]);

  const fetchMerchantSuggestions = async (query: string) => {
    try {
      const allTxns = await getAllTransactions();
      const merchants = Array.from(
        new Set(
          allTxns
            .map((t) => t.merchant)
            .filter((m) => m.toLowerCase().includes(query.toLowerCase()))
        )
      );
      setMerchantSuggestions(merchants.slice(0, 5));
    } catch (error) {
      console.error('Failed to fetch suggestions:', error);
    }
  };

  const handleSave = async () => {
    if (!amount || !merchant || !category) {
      Alert.alert('Validation Error', 'Please fill in amount, merchant, and category');
      return;
    }

    try {
      setIsLoading(true);
      const newTransaction: Partial<Transaction> = {
        amount: parseFloat(amount),
        merchant: merchant,
        merchantNormalized: merchant.toUpperCase(),
        category,
        transactionType: transactionType as any,
        source: 'manual',
        notes,
        moodEmoji: selectedMoodEmoji,
        date: new Date().toISOString().split('T')[0],
        confidence: 1,
      };

      await insertTransaction(newTransaction);
      onSave(newTransaction);

      // Reset form
      setAmount('');
      setMerchant('');
      setCategory('Food');
      setSelectedMoodEmoji('😊');
      setNotes('');
      setTransactionType('debit');

      onClose();
    } catch (error) {
      console.error('Failed to save transaction:', error);
      Alert.alert('Error', 'Failed to save transaction');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={[styles.overlay, { backgroundColor: 'rgba(0, 0, 0, 0.5)' }]}>
        <View style={[styles.container, { backgroundColor: colors.background }]}>
          {/* Header */}
          <View
            style={[
              styles.header,
              {
                backgroundColor: colors.surface,
                borderBottomColor: colors.border,
              },
            ]}
          >
            <TouchableOpacity onPress={onClose}>
              <Text style={[styles.cancelButton, { color: colors.accent }]}>Cancel</Text>
            </TouchableOpacity>
            <Text style={[styles.headerTitle, { color: colors.text }]}>Add Transaction</Text>
            <TouchableOpacity onPress={handleSave} disabled={isLoading}>
              <Text style={[styles.saveButton, { color: colors.accent }]}>
                {isLoading ? 'Saving...' : 'Save'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Form */}
          <ScrollView style={styles.form} keyboardShouldPersistTaps="handled">
            {/* Amount */}
            <View style={styles.formSection}>
              <Text style={[styles.label, { color: colors.text }]}>Amount (₹)</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
                placeholder="Enter amount"
                placeholderTextColor={colors.textTertiary}
                keyboardType="decimal-pad"
                value={amount}
                onChangeText={setAmount}
              />
            </View>

            {/* Merchant */}
            <View style={styles.formSection}>
              <Text style={[styles.label, { color: colors.text }]}>Merchant</Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
                placeholder="Enter merchant name"
                placeholderTextColor={colors.textTertiary}
                value={merchant}
                onChangeText={setMerchant}
              />
              {merchantSuggestions.length > 0 && (
                <View style={[styles.suggestions, { borderColor: colors.border }]}>
                  {merchantSuggestions.map((sug) => (
                    <TouchableOpacity
                      key={sug}
                      style={[
                        styles.suggestionItem,
                        { borderBottomColor: colors.border },
                      ]}
                      onPress={() => {
                        setMerchant(sug);
                        setMerchantSuggestions([]);
                      }}
                    >
                      <Text style={[styles.suggestionText, { color: colors.text }]}>
                        {sug}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </View>

            {/* Transaction Type */}
            <View style={styles.formSection}>
              <Text style={[styles.label, { color: colors.text }]}>Type</Text>
              <View style={styles.typeGrid}>
                {transactionTypes.map((type) => (
                  <TouchableOpacity
                    key={type.value}
                    style={[
                      styles.typeButton,
                      {
                        backgroundColor:
                          transactionType === type.value ? colors.accent : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => setTransactionType(type.value)}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        {
                          color:
                            transactionType === type.value ? '#FFFFFF' : colors.text,
                        },
                      ]}
                    >
                      {type.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Category */}
            <View style={styles.formSection}>
              <Text style={[styles.label, { color: colors.text }]}>Category</Text>
              <View style={styles.categoryGrid}>
                {categories.map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.categoryButton,
                      {
                        backgroundColor:
                          category === cat ? colors.accent : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => setCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.categoryButtonText,
                        {
                          color: category === cat ? '#FFFFFF' : colors.text,
                        },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Mood Emoji */}
            <View style={styles.formSection}>
              <Text style={[styles.label, { color: colors.text }]}>How are you feeling?</Text>
              <View style={styles.emojiGrid}>
                {MOOD_EMOJIS.map((emoji) => (
                  <TouchableOpacity
                    key={emoji}
                    style={[
                      styles.emojiButton,
                      {
                        backgroundColor:
                          selectedMoodEmoji === emoji ? colors.accent : colors.surface,
                        borderColor: colors.border,
                      },
                    ]}
                    onPress={() => setSelectedMoodEmoji(emoji)}
                  >
                    <Text style={styles.emoji}>{emoji}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Notes */}
            <View style={styles.formSection}>
              <Text style={[styles.label, { color: colors.text }]}>Notes (Optional)</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  {
                    backgroundColor: colors.surface,
                    color: colors.text,
                    borderColor: colors.border,
                  },
                ]}
                placeholder="Add notes..."
                placeholderTextColor={colors.textTertiary}
                multiline
                numberOfLines={3}
                value={notes}
                onChangeText={setNotes}
              />
            </View>

            <View style={{ height: 20 }} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  container: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  form: {
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  formSection: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
  },
  textArea: {
    paddingVertical: 12,
    textAlignVertical: 'top',
  },
  suggestions: {
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
  },
  suggestionItem: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  suggestionText: {
    fontSize: 14,
  },
  typeGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    flex: 1,
    minWidth: '48%',
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  categoryButtonText: {
    fontSize: 13,
    fontWeight: '500',
  },
  emojiGrid: {
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-around',
  },
  emojiButton: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emoji: {
    fontSize: 24,
  },
});
