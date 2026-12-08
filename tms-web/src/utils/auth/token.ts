import Cookies from "js-cookie";

/**
 * 自定义事件名：accessToken 写入 Cookie 且值发生变化时触发（含刷新、登录等）。
 */
export const ACCESS_TOKEN_CHANGED = "ec:access-token-changed";

/**
 * 自定义事件名：accessToken 被清除时触发（登出等）。
 */
export const ACCESS_TOKEN_CLEARED = "ec:access-token-cleared";

const COOKIE_OPTS = {
  path: "/",
  // 不设置 domain：避免 localhost / IP 下会话 Cookie 写入异常
} as const;

/**
 * 从 Cookie 读取当前 accessToken。
 *
 * @returns token 字符串；不存在时返回空串
 */
export function getAccessToken(): string {
  return Cookies.get("accessToken") ?? "";
}

function clearAccessTokenCookies() {
  Cookies.remove("accessToken", COOKIE_OPTS);
  // 兼容旧版曾带 domain 写入的 Cookie，避免关页后读到空/脏值
  Cookies.remove("accessToken", { path: "/", domain: window.location.hostname });
}

/**
 * 写入会话 accessToken Cookie，并在值变化时分发 ACCESS_TOKEN_CHANGED。
 *
 * @param token 新的 accessToken；空串时不写入
 */
export function setAccessToken(token: string): void {
  if (!token) return;
  const prev = getAccessToken();
  clearAccessTokenCookies();
  // 会话 Cookie：不设 expires，关浏览器即丢失；有效性由服务端 401 判定后再 refresh
  Cookies.set("accessToken", token, COOKIE_OPTS);
  if (prev !== token) {
    window.dispatchEvent(new CustomEvent(ACCESS_TOKEN_CHANGED, { detail: { token } }));
  }
}

/**
 * 清除本地 accessToken Cookie；若原先存在则分发 ACCESS_TOKEN_CLEARED。
 * refreshToken 为 httpOnly，需服务端 /api/logout 清除。
 */
export function removeToken(): void {
  const hadToken = !!getAccessToken();
  clearAccessTokenCookies();
  // refreshToken 为服务端 httpOnly Cookie，需调用 /api/logout 清除
  if (hadToken) {
    window.dispatchEvent(new CustomEvent(ACCESS_TOKEN_CLEARED));
  }
}
