/**
 * App State Management
 * Global store for app state, user preferences, and initialization
 */

import { create } from 'zustand';
import { Transaction } from './types';

export interface AppState {
  // User settings
  monthlyIncome: number;
  setMonthlyIncome: (income: number) => void;

  // Onboarding
  isOnboarded: boolean;
  hasGrantedSmsPermission: boolean;
  setOnboarded: (onboarded: boolean) => void;
  setSmsPermission: (granted: boolean) => void;

  // Database initialization
  isDbInitialized: boolean;
  setDbInitialized: (initialized: boolean) => void;

  // Current date context
  currentMonth: string; // YYYY-MM
  setCurrentMonth: (month: string) => void;

  // Transaction filters
  selectedCategory: string | null;
  selectedBank: string | null;
  dateRange: { start: string; end: string } | null;
  setSelectedCategory: (category: string | null) => void;
  setSelectedBank: (bank: string | null) => void;
  setDateRange: (range: { start: string; end: string } | null) => void;

  // UI state
  activeTab: 'home' | 'transactions' | 'budgets' | 'settings';
  setActiveTab: (tab: 'home' | 'transactions' | 'budgets' | 'settings') => void;

  // Quick add modal
  isQuickAddOpen: boolean;
  openQuickAdd: () => void;
  closeQuickAdd: () => void;

  // Refresh triggers
  transactionRefreshTrigger: number;
  triggerTransactionRefresh: () => void;
}

export const useAppState = create<AppState>((set) => {
  const now = new Date();
  const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  return {
    monthlyIncome: 0,
    setMonthlyIncome: (income) => set({ monthlyIncome: income }),

    isOnboarded: false,
    hasGrantedSmsPermission: false,
    setOnboarded: (onboarded) => set({ isOnboarded: onboarded }),
    setSmsPermission: (granted) => set({ hasGrantedSmsPermission: granted }),

    isDbInitialized: false,
    setDbInitialized: (initialized) => set({ isDbInitialized: initialized }),

    currentMonth,
    setCurrentMonth: (month) => set({ currentMonth: month }),

    selectedCategory: null,
    selectedBank: null,
    dateRange: null,
    setSelectedCategory: (category) => set({ selectedCategory: category }),
    setSelectedBank: (bank) => set({ selectedBank: bank }),
    setDateRange: (range) => set({ dateRange: range }),

    activeTab: 'home',
    setActiveTab: (tab) => set({ activeTab: tab }),

    isQuickAddOpen: false,
    openQuickAdd: () => set({ isQuickAddOpen: true }),
    closeQuickAdd: () => set({ isQuickAddOpen: false }),

    transactionRefreshTrigger: 0,
    triggerTransactionRefresh: () =>
      set((state) => ({ transactionRefreshTrigger: state.transactionRefreshTrigger + 1 })),
  };
});

/**
 * Hook to get current month formatted
 */
export function useCurrentMonthFormatted(): string {
  const currentMonth = useAppState((state) => state.currentMonth);
  const [year, month] = currentMonth.split('-');
  const date = new Date(parseInt(year), parseInt(month) - 1);
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}
