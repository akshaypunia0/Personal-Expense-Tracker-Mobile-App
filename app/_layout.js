import { useEffect, useMemo } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts } from 'expo-font';
import { Appearance, Platform, StyleSheet, View } from 'react-native';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider as NavigationThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as SystemUI from 'expo-system-ui';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from '../src/context/AppContext.js';
import { ThemeProvider, startupBackground, useTheme } from '../src/context/ThemeContext.js';

SplashScreen.preventAutoHideAsync().catch(() => {});

function Navigation() {
  const theme = useTheme();
  const { preferencesReady } = useApp();
  const [iconsReady, iconsError] = useFonts(Ionicons.font);
  const ready = preferencesReady && (iconsReady || !!iconsError);
  const navigationTheme = useMemo(() => {
    const base = theme.dark ? DarkTheme : DefaultTheme;
    return {
      ...base,
      colors: { ...base.colors, primary: theme.accent, background: theme.bg, card: theme.tab,
        text: theme.text, border: theme.line, notification: theme.danger }
    };
  }, [theme]);

  useEffect(() => {
    if (!ready) return;
    let active = true;
    Appearance.setColorScheme(theme.dark ? 'dark' : 'light');
    SystemUI.setBackgroundColorAsync(theme.bg).catch(() => {}).then(() => {
      if (active) SplashScreen.hideAsync().catch(() => {});
    });
    return () => { active = false; };
  }, [ready, theme]);

  if (!ready) return <View style={styles.startup} />;
  return <View style={[styles.root, { backgroundColor: theme.bg }]}>
    <NavigationThemeProvider value={navigationTheme}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <Stack screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: theme.bg },
        animation: Platform.OS === 'android' ? 'none' : 'default'
      }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="transaction/add" />
        <Stack.Screen name="transaction/edit" />
        <Stack.Screen name="transaction/categories" />
      </Stack>
    </NavigationThemeProvider>
  </View>;
}

export default function RootLayout() {
  return <SafeAreaProvider initialMetrics={initialWindowMetrics} style={styles.root}>
    <AppProvider><ThemeProvider><Navigation /></ThemeProvider></AppProvider>
  </SafeAreaProvider>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  startup: { flex: 1, backgroundColor: startupBackground }
});
