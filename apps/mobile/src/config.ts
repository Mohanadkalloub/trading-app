import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { WS_PATH } from '@trading-app/shared';

/**
 * Resolves the mock server address:
 * 1. EXPO_PUBLIC_API_URL if set (e.g. a deployed backend).
 * 2. The host the Metro bundler runs on, so a physical phone on the same Wi-Fi just works.
 * 3. The Android emulator's alias for the host machine, then localhost.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/$/, '');

  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  const host = devHost ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost');
  return `http://${host}:4000`;
}

export const API_URL = resolveApiUrl();
export const WS_URL = API_URL.replace(/^http/, 'ws') + WS_PATH;
