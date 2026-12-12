import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { getUserInfoApi, loginApi, logoutApi, registerApi } from '../api/auth';
import { STORAGE_KEYS } from '../constants/storage';
import { ApiError, DriverRegisterType, RegisterPayload } from '../interface';
import { setAccessToken, setUnauthorizedHandler } from '../utils/token';

export type AuthUser = {
  id: string;
  name: string;
  phone: string;
  account: string;
  email?: string;
  sex?: string;
  avatar?: string;
  /** social=社会；company=自有；缺省按自有 */
  driverType?: DriverRegisterType | string;
  companyName?: string;
};

/** 无档案或未知类型时按自有司机处理（不展示运费） */
export function isCompanyDriver(driverType?: string | null) {
  return driverType !== 'social';
}

type AuthState = {
  token: string | null;
  user: AuthUser | null;
  loggingIn: boolean;
  registering: boolean;
  hydrate: () => Promise<void>;
  login: (account: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => Promise<void>;
};

function mapUser(info: Awaited<ReturnType<typeof getUserInfoApi>>, fallbackAccount: string): AuthUser {
  const user = info.user ?? info;
  return {
    id: `${user.userId ?? ''}`,
    name: user.userName || user.account || '用户',
    phone: user.phone || fallbackAccount,
    account: user.account || user.userName || fallbackAccount,
    email: user.email || undefined,
    sex: user.sex || undefined,
    avatar: user.avatar || user.fullAvatar || undefined,
    driverType: user.driverType || 'company',
    companyName: user.companyName || undefined,
  };
}

async function persistSession(token: string, user: AuthUser) {
  setAccessToken(token);
  await Promise.all([
    AsyncStorage.setItem(STORAGE_KEYS.AUTH_TOKEN, token),
    AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user)),
  ]);
}

export const useAuthStore = create<AuthState>((set, get) => {
  setUnauthorizedHandler(() => {
    void get().clearSession();
  });

  return {
    token: null,
    user: null,
    loggingIn: false,
    registering: false,

    hydrate: async () => {
      try {
        const [token, userRaw] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.AUTH_TOKEN),
          AsyncStorage.getItem(STORAGE_KEYS.AUTH_USER),
        ]);
        setAccessToken(token);
        set({
          token,
          user: userRaw ? (JSON.parse(userRaw) as AuthUser) : null,
        });

        if (token) {
          try {
            const info = await getUserInfoApi();
            const user = mapUser(info, get().user?.account || '');
            await AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
            set({ user });
          } catch {
            // token 失效时由接口 401 清理；网络失败保留本地会话
          }
        }
      } catch {
        setAccessToken(null);
        set({ token: null, user: null });
      }
    },

    login: async (account, password) => {
      set({ loggingIn: true });
      try {
        const token = await loginApi(account.trim(), password);
        if (!token) {
          throw new ApiError('登录成功但未返回令牌');
        }
        setAccessToken(token);
        const info = await getUserInfoApi();
        const user = mapUser(info, account.trim());
        await persistSession(token, user);
        set({ token, user, loggingIn: false });
      } catch (error) {
        setAccessToken(null);
        set({ loggingIn: false });
        throw error;
      }
    },

    register: async (payload) => {
      set({ registering: true });
      try {
        await registerApi({
          ...payload,
          account: payload.account.trim(),
          phone: payload.phone.trim(),
          idCard: payload.idCard.trim().toUpperCase(),
          email: payload.email?.trim() || undefined,
          companyName: payload.companyName?.trim() || undefined,
        });
        set({ registering: false });
      } catch (error) {
        set({ registering: false });
        throw error;
      }
    },

    refreshUser: async () => {
      const token = get().token;
      if (!token) return;
      const info = await getUserInfoApi();
      const user = mapUser(info, get().user?.account || '');
      await AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
      set({ user });
    },

    logout: async () => {
      await logoutApi();
      await get().clearSession();
    },

    clearSession: async () => {
      setAccessToken(null);
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN),
        AsyncStorage.removeItem(STORAGE_KEYS.AUTH_USER),
      ]);
      set({ token: null, user: null });
    },
  };
});
