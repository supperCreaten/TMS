import { RegisterPayload, UserInfoRes } from '../interface';
import { aesEncrypt } from '../utils/crypto';
import { http } from '../utils/http';

export async function loginApi(account: string, password: string) {
  return http.post<string>(
    '/login',
    {
      account: aesEncrypt(account),
      password: aesEncrypt(password),
      clientType: 'app',
    },
    { auth: false, showLoading: true },
  );
}

export async function registerApi(payload: RegisterPayload) {
  return http.post<unknown>(
    '/register',
    {
      account: aesEncrypt(payload.account),
      password: aesEncrypt(payload.password),
      phone: payload.phone,
      idCard: payload.idCard,
      email: payload.email || undefined,
      sex: payload.sex,
      driverType: payload.driverType,
      companyName: payload.companyName || undefined,
    },
    { auth: false, showLoading: true },
  );
}

export async function getUserInfoApi() {
  return http.get<UserInfoRes>('/userInfo', { showLoading: false });
}

export async function logoutApi() {
  try {
    await http.post('/logout', undefined, { showLoading: true });
  } catch {
    // 本地退出仍继续清理
  }
}
