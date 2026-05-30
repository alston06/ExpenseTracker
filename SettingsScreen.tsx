/**
 * Settings Screen
 * App configuration and preferences
 */

import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { useThemeColors, useTheme } from '../useTheme';
import { useAppState } from '../useAppState';

export function SettingsScreen() {
  const colors = useThemeColors();
  const { theme, toggleTheme } = useTheme();
  const { monthlyIncome, setMonthlyIncome } = useAppState();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Theme Section */}
      <View style={[styles.section, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>

        <TouchableOpacity
          style={[
            styles.settingRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              Currently: {theme === 'dark' ? 'On' : 'Off'}
            </Text>
          </View>
          <Switch
            value={theme === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ false: colors.textTertiary, true: colors.accent }}
            thumbColor={theme === 'dark' ? colors.accent : colors.textTertiary}
          />
        </TouchableOpacity>
      </View>

      {/* Preferences Section */}
      <View style={[styles.section, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Preferences</Text>

        <TouchableOpacity
          style={[
            styles.settingRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Monthly Income</Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              ₹{monthlyIncome.toLocaleString('en-IN')}
            </Text>
          </View>
          <Text style={[styles.settingArrow, { color: colors.textTertiary }]}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.settingRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Categories</Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              Manage spending categories
            </Text>
          </View>
          <Text style={[styles.settingArrow, { color: colors.textTertiary }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Security Section */}
      <View style={[styles.section, { borderBottomColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Security</Text>

        <TouchableOpacity
          style={[
            styles.settingRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Biometric Lock</Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              Fingerprint / Face ID
            </Text>
          </View>
          <Switch
            value={false}
            onValueChange={() => {}}
            trackColor={{ false: colors.textTertiary, true: colors.accent }}
            thumbColor={colors.textTertiary}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.settingRow,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text style={[styles.settingLabel, { color: colors.text }]}>Cloud Backup</Text>
            <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
              Not configured
            </Text>
          </View>
          <Text style={[styles.settingArrow, { color: colors.textTertiary }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Info Section */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>About</Text>

        <View
          style={[
            styles.infoBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.infoLabel, { color: colors.text }]}>FinTrack</Text>
          <Text style={[styles.infoVersion, { color: colors.textSecondary }]}>v1.0.0</Text>
          <Text style={[styles.infoDescription, { color: colors.textSecondary }]}>
            Personal Finance App for Indian Users
          </Text>

          <View style={[styles.infoLinks, { borderTopColor: colors.border }]}>
            <TouchableOpacity>
              <Text style={[styles.infoLink, { color: colors.accent }]}>Privacy Policy</Text>
            </TouchableOpacity>
            <TouchableOpacity>
              <Text style={[styles.infoLink, { color: colors.accent }]}>Terms of Service</Text>
            </TouchableOpacity>
            <TouchableOpacity>
              <Text style={[styles.infoLink, { color: colors.accent }]}>Contact Us</Text>
            </TouchableOpacity>
          </View>
        </View>

        <Text style={[styles.footerNote, { color: colors.textTertiary }]}>
          All data is encrypted and stored locally on your device. No cloud sync. No analytics.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  section: {
    paddingHorizontal: 16,
    paddingVertical: 20,
    borderBottomWidth: 1,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 10,
  },
  settingLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 12,
  },
  settingArrow: {
    fontSize: 20,
  },
  infoBox: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  infoLabel: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 4,
  },
  infoVersion: {
    fontSize: 12,
    marginBottom: 8,
  },
  infoDescription: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
  },
  infoLinks: {
    flexDirection: 'row',
    borderTopWidth: 1,
    paddingTopWidth: 12,
    marginTopWidth: 12,
    gap: 16,
    paddingTop: 12,
    marginTop: 12,
  },
  infoLink: {
    fontSize: 12,
    fontWeight: '600',
  },
  footerNote: {
    fontSize: 12,
    textAlign: 'center',
    marginVertical: 16,
  },
});
