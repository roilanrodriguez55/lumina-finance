import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { AppProvider, useApp } from './src/context/AppContext';
import { AppNavigator } from './src/navigation';
import { AddTransactionModal } from './src/components/AddTransactionModal';
import { COLORS } from './src/utils/theme';

const GlobalModals = () => {
  const { showAddTransactionModal, closeAddTransactionModal } = useApp();
  return <AddTransactionModal visible={showAddTransactionModal} onClose={closeAddTransactionModal} />;
};

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: COLORS.bg }}>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="light" />
          <AppNavigator />
          <GlobalModals />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}