/**
 * Root Navigation Component
 * Orchestrates onboarding vs. main app navigation
 */

import React, { useEffect, useState } from 'react';
import { View, ActivityIndicator } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAppState } from '../useAppState';
import { useThemeColors } from '../useTheme';
import { OnboardingPermissionScreen } from '../OnboardingPermissionScreen';
import { OnboardingIncomeScreen } from '../OnboardingIncomeScreen';
import { OnboardingBudgetScreen } from '../OnboardingBudgetScreen';
import { MainTabNavigator } from './MainTabNavigator';
import { QuickAddModal } from '../QuickAddModal';
import * as Permissions from 'expo-permissions';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const colors = useThemeColors();
  const {
    isOnboarded,
    setOnboarded,
    hasGrantedSmsPermission,
    setSmsPermission,
    monthlyIncome,
    setMonthlyIncome,
    setDbInitialized,
    isQuickAddOpen,
    closeQuickAdd,
    triggerTransactionRefresh,
  } = useAppState();

  const [isLoading, setIsLoading] = useState(true);
  const [onboardingStep, setOnboardingStep] = useState(0); // 0=permission, 1=income, 2=budget

  useEffect(() => {
    initializeApp();
  }, []);

  const initializeApp = async () => {
    try {
      // Initialize database (would be called here in real app)
      setDbInitialized(true);
      setIsLoading(false);
    } catch (error) {
      console.error('Failed to initialize app:', error);
      setIsLoading(false);
    }
  };

  const handleGrantPermission = async () => {
    try {
      const { status } = await Permissions.askAsync(Permissions.SMS);
      setSmsPermission(status === 'granted');
      if (status === 'granted') {
        setOnboardingStep(1);
      }
    } catch (error) {
      console.error('Failed to request SMS permission:', error);
    }
  };

  const handleSkipPermission = () => {
    setOnboardingStep(1);
  };

  const handleSetIncome = (income: number) => {
    setMonthlyIncome(income);
    setOnboardingStep(2);
  };

  const handleSkipIncome = () => {
    setOnboardingStep(2);
  };

  const handleFinishBudget = (budget: number) => {
    setOnboarded(true);
  };

  const handleSkipBudget = () => {
    setOnboarded(true);
  };

  const handleQuickAddSave = () => {
    triggerTransactionRefresh();
    closeQuickAdd();
  };

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          justifyContent: 'center',
          alignItems: 'center',
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  return (
    <>
      <NavigationContainer>
        {!isOnboarded ? (
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              animationEnabled: true,
            }}
          >
            {onboardingStep === 0 && (
              <Stack.Screen
                name="OnboardingPermission"
                options={{ animationEnabled: false }}
              >
                {() => (
                  <OnboardingPermissionScreen
                    onGrantPermission={handleGrantPermission}
                    onSkip={handleSkipPermission}
                  />
                )}
              </Stack.Screen>
            )}

            {onboardingStep >= 1 && (
              <Stack.Screen name="OnboardingIncome" options={{ animationEnabled: false }}>
                {() => (
                  <OnboardingIncomeScreen
                    onContinue={handleSetIncome}
                    onSkip={handleSkipIncome}
                  />
                )}
              </Stack.Screen>
            )}

            {onboardingStep >= 2 && (
              <Stack.Screen name="OnboardingBudget" options={{ animationEnabled: false }}>
                {() => (
                  <OnboardingBudgetScreen
                    monthlyIncome={monthlyIncome || 50000}
                    onFinish={handleFinishBudget}
                    onSkip={handleSkipBudget}
                  />
                )}
              </Stack.Screen>
            )}
          </Stack.Navigator>
        ) : (
          <MainTabNavigator />
        )}
      </NavigationContainer>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={isQuickAddOpen}
        onClose={closeQuickAdd}
        onSave={handleQuickAddSave}
      />
    </>
  );
}
