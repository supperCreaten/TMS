import store from "@/store";
import { removeToken } from "./token";

/**
 * 调用登出接口、清空 Redux 登录态与 accessToken，并跳转登录页。
 * 接口失败时仍清理本地状态。
 */
export async function logout() {
  try {
    const { logout: requestLogout } = await import("@/api/common");
    await requestLogout();
  } catch {
    // 网络异常或 token 已失效时仍清理本地登录态
  }
  store.dispatch({ type: "auth/logout" });
  removeToken();
  window.location.href = "#/login";
}
