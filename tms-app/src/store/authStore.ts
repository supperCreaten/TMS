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
  /** App 使用手机号登录 */
  login: (phone: string, password: string) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  clearSession: () => Promise<void>;
};

function mapUser(info: Awaited<ReturnType<typeof getUserInfoApi>> | null | undefined, fallbackAccount: string): AuthUser {
  const user = info?.user ?? info;
  return {
    id: `${user?.userId ?? ''}`,
    name: user?.userName ?? user?.account ?? '用户',
    phone: user?.phone ?? fallbackAccount,
    account: user?.account ?? user?.userName ?? fallbackAccount,
    email: user?.email ?? undefined,
    sex: user?.sex ?? undefined,
    avatar: user?.avatar ?? user?.fullAvatar ?? undefined,
    driverType: user?.driverType ?? 'company',
    companyName: user?.companyName ?? undefined,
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
        const localUser = userRaw ? (JSON.parse(userRaw) as AuthUser) : null;

        // 无本地令牌：保持未登录，不触发角标等业务请求
        if (!token) {
          setAccessToken(null);
          set({ token: null, user: null });
          return;
        }

        // 先只挂到请求头，等校验通过后再写入 store.token，避免无效 token 触发 myPageQuery 等接口弹 Toast
        setAccessToken(token);
        try {
          const info = await getUserInfoApi({ silent: true });
          const user = mapUser(info, localUser?.account ?? '');
          await AsyncStorage.setItem(STORAGE_KEYS.AUTH_USER, JSON.stringify(user));
          set({ token, user });
        } catch (error) {
          if (error instanceof ApiError && error.code === 401) {
            // 令牌失效：静默清会话，回到登录页（拦截器已 notifyUnauthorized）
            setAccessToken(null);
            await Promise.all([
              AsyncStorage.removeItem(STORAGE_KEYS.AUTH_TOKEN),
              AsyncStorage.removeItem(STORAGE_KEYS.AUTH_USER),
            ]);
            set({ token: null, user: null });
            return;
          }
          // 网络失败等：保留本地会话，仍写入 token（角标请求失败会被 badgeStore 吞掉）
          set({ token, user: localUser });
        }
      } catch {
        setAccessToken(null);
        set({ token: null, user: null });
      }
    },

    login: async (phone, password) => {
      set({ loggingIn: true });
      try {
        const phoneValue = phone.trim();
        const token = await loginApi(phoneValue, password);
        if (!token) {
          throw new ApiError('登录成功但未返回令牌');
        }
        setAccessToken(token);
        const info = await getUserInfoApi();
        const user = mapUser(info, phoneValue);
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
          phone: payload.phone.trim(),
          idCard: payload.idCard.trim().toUpperCase(),
          email: payload.email?.trim() || undefined,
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
      const user = mapUser(info, get().user?.account ?? '');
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
