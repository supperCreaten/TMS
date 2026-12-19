import { RegisterPayload, UserInfoRes } from '../interface';
import { aesEncrypt } from '../utils/crypto';
import { http } from '../utils/http';

export async function loginApi(phone: string, password: string) {
  return http.post<string>(
    '/login',
    {
      phone: aesEncrypt(phone),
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
      password: aesEncrypt(payload.password),
      phone: payload.phone,
      idCard: payload.idCard,
      email: payload.email || undefined,
      sex: payload.sex,
    },
    { auth: false, showLoading: true },
  );
}

export async function getUserInfoApi(options?: { silent?: boolean }) {
  return http.get<UserInfoRes>('/userInfo', {
    showLoading: false,
    silent: options?.silent,
  });
}

export async function logoutApi() {
  try {
    await http.post('/logout', undefined, { showLoading: true });
  } catch {
    // 本地退出仍继续清理
  }
}

/** 忘记密码：按账号重置（免登录，账号/密码 AES 加密） */
export async function forgotPasswordApi(account: string, password: string) {
  return http.post<void>(
    '/user/changePassword',
    {
      account: aesEncrypt(account),
      password: aesEncrypt(password),
    },
    { auth: false, showLoading: true },
  );
}
