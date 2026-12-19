import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MainShell } from './src/screens/MainShell';
import { AppProvider, useApp } from './src/store/AppContext';

const RootWithTheme: React.FC = () => {
  const { palette } = useApp();
  return (
    <>
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />
      <MainShell />
    </>
  );
};

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <RootWithTheme />
      </AppProvider>
    </SafeAreaProvider>
  );
}
