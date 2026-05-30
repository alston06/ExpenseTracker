/**
 * Main Tab Navigator
 * Orchestrates home, transactions, budgets, settings tabs
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useThemeColors } from '../useTheme';
import { HomeScreen } from '../HomeScreen';
import { TransactionsScreen } from '../TransactionsScreen';
import { BudgetsScreen } from '../BudgetsScreen';
import { SettingsScreen } from '../SettingsScreen';

const Tab = createBottomTabNavigator();

export function MainTabNavigator() {
  const colors = useThemeColors();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        headerStyle: {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
          borderBottomWidth: 1,
        },
        headerTintColor: colors.text,
        headerTitleStyle: {
          fontWeight: '600',
        },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          paddingBottom: 8,
          paddingTop: 8,
          height: 60,
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '500',
          marginTop: 4,
        },
        tabBarIconStyle: {
          marginBottom: -4,
        },
      })}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          title: 'Home',
          tabBarLabel: 'Home',
          tabBarIcon: ({ color, size }) => (
            <span style={{ fontSize: 20 }}>🏠</span>
          ),
        }}
      />

      <Tab.Screen
        name="TransactionsTab"
        component={TransactionsScreen}
        options={{
          title: 'Transactions',
          tabBarLabel: 'Transactions',
          tabBarIcon: ({ color, size }) => (
            <span style={{ fontSize: 20 }}>💸</span>
          ),
        }}
      />

      <Tab.Screen
        name="BudgetsTab"
        component={BudgetsScreen}
        options={{
          title: 'Budgets',
          tabBarLabel: 'Budgets',
          tabBarIcon: ({ color, size }) => (
            <span style={{ fontSize: 20 }}>📊</span>
          ),
        }}
      />

      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          title: 'Settings',
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <span style={{ fontSize: 20 }}>⚙️</span>
          ),
        }}
      />
    </Tab.Navigator>
  );
}
