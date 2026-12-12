import 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform, StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RequestLoadingHost } from './src/components/RequestLoadingHost/RequestLoadingHost';
import { ToastHost } from './src/components/ToastHost/ToastHost';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useAppStore } from './src/store/appStore';
import { useAuthStore } from './src/store/authStore';
import { lockWebViewport } from './src/web/lockViewport';

export default function App() {
  const hydrateApp = useAppStore((s) => s.hydrate);
  const hydrateAuth = useAuthStore((s) => s.hydrate);

  useEffect(() => {
    lockWebViewport();
    void Promise.all([hydrateApp(), hydrateAuth()]);
  }, [hydrateApp, hydrateAuth]);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider style={styles.safe}>
        <StatusBar style="dark" />
        <RootNavigator />
        <ToastHost />
        <RequestLoadingHost />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    overflow: 'hidden',
    ...(Platform.OS === 'web' ? ({ height: '100%' } as object) : null),
  },
  safe: {
    flex: 1,
    ...(Platform.OS === 'web' ? ({ height: '100%', overflow: 'hidden' } as object) : null),
  },
});
