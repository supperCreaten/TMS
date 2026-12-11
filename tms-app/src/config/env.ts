import { Platform } from 'react-native';

/**
 * API 根路径（已含 /api）。
 * 可用 EXPO_PUBLIC_API_URL 覆盖，例如：
 * - Web: http://localhost:8080/api
 * - Android 模拟器: http://10.0.2.2:8080/api
 * - 真机: http://192.168.x.x:8080/api
 */
function resolveDefaultApiBaseUrl() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:8081/api';
  }
  return 'http://localhost:8081/api';
}

export const API_BASE_URL = resolveDefaultApiBaseUrl();
