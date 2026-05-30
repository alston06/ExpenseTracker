/**
 * Theme & Colors Configuration
 * Supports light and dark modes
 */

export const COLORS = {
  light: {
    background: '#FFFFFF',
    surface: '#F5F5F5',
    surfaceHigh: '#FAFAFA',
    text: '#000000',
    textSecondary: '#666666',
    textTertiary: '#999999',
    border: '#E0E0E0',
    accent: '#4CAF50',
    accentLight: '#E8F5E9',
    error: '#F44336',
    warning: '#FF9800',
    success: '#4CAF50',
    info: '#2196F3',
  },
  dark: {
    background: '#121212',
    surface: '#1E1E1E',
    surfaceHigh: '#2A2A2A',
    text: '#FFFFFF',
    textSecondary: '#B3B3B3',
    textTertiary: '#808080',
    border: '#404040',
    accent: '#81C784',
    accentLight: '#1B5E20',
    error: '#CF6679',
    warning: '#FFB74D',
    success: '#81C784',
    info: '#64B5F6',
  },
};

export const CATEGORY_COLORS: Record<string, { bg: string; text: string }> = {
  Food: { bg: '#FFE0B2', text: '#E65100' },
  Travel: { bg: '#BBDEFB', text: '#0D47A1' },
  Shopping: { bg: '#F8BBD0', text: '#880E4F' },
  Entertainment: { bg: '#E1BEE7', text: '#4A148C' },
  Utilities: { bg: '#C8E6C9', text: '#1B5E20' },
  Healthcare: { bg: '#FFCCBC', text: '#BF360C' },
  Uncategorized: { bg: '#F0F0F0', text: '#424242' },
};

export const MOOD_EMOJIS = ['😊', '😐', '😢', '😡', '🤑', '😂', '🥰', '😴'];

export const TRANSACTION_ICONS: Record<string, string> = {
  Food: '🍔',
  Travel: '✈️',
  Shopping: '🛍️',
  Entertainment: '🎬',
  Utilities: '📱',
  Healthcare: '🏥',
  debit: '💸',
  credit: '💵',
  transfer: '↔️',
  atm: '🏧',
};

export type Theme = 'light' | 'dark';

export type ThemeColors = typeof COLORS.light;
