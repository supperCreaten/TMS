import type { AxiosRequestConfig } from "axios"
import type { MenuInfo, UploadResult, UserInfoRes } from "@/interface"
import request from "@/utils/service"

/** 登录与通用 API */
export default {
  /** 登录 */
  login: (data: Record<string, unknown>) =>
    request.post<string>("/api/login", data,),
  /** 当前用户授权菜单路由 */
  getAuthMenus: () => request.get<MenuInfo[]>("/api/authRoutes"),
  /** 当前登录用户信息 */
  getUserInfo: () => request.get<UserInfoRes>("/api/userInfo",),
  /** 刷新 Token */
  refreshToken: () => request.get<string>("/api/refreshToken", ),
  /** 退出登录 */
  logout: () => request.post<void>("/api/logout"),
  /** 修改密码（管理端） */
  changePassword: (data: Record<string, unknown>) => request.post<void>("/api/user/changePassword", data),
  /** 个人中心：修改基本资料 */
  updateProfile: (data: Record<string, unknown>) => request.put<void>("/api/user/profile", data),
  /** 个人中心：修改密码 */
  updateProfilePassword: (data: { oldPassword: string; newPassword: string }) =>
    request.put<void>("/api/user/profile/updatePwd", data),
  /** 解密敏感字段 */
  decryptSensitive: (data: { cipherText: string; secretKey: string }) =>
    request.post<string>("/api/decryptSensitive", data),
  /** 通用文件上传 */
  uploadApi: (data: FormData, config?: AxiosRequestConfig) =>
    request.post<UploadResult>("/api/upload", data, config),
}
