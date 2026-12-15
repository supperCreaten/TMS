import type { AxiosRequestConfig } from "axios"
import type { MenuInfo, UploadResult, UserInfoRes } from "@/interface"
import request from "@/utils/service"

/** 登录 */
export const login = (body: Record<string, unknown>) =>
  request.post<string>("/api/login", { ...body, clientType: "web" })

/** 当前用户授权菜单路由 */
export const getAuthMenus = () => request.get<MenuInfo[]>("/api/authRoutes")

/** 当前登录用户信息 */
export const getUserInfo = () => request.get<UserInfoRes>("/api/userInfo")

/** 刷新 Token */
export const refreshToken = () => request.get<string>("/api/refreshToken")

/** 退出登录 */
export const logout = () => request.post<void>("/api/logout")

/** 修改密码（管理端） */
export const changePassword = (data: Record<string, unknown>) => request.post<void>("/api/user/changePassword", data)

/** 个人中心：修改基本资料 */
export const updateProfile = (data: Record<string, unknown>) => request.put<void>("/api/user/profile", data)

/** 个人中心：修改密码 */
export const updateProfilePassword = (data: { oldPassword: string; newPassword: string }) =>
  request.put<void>("/api/user/profile/updatePwd", data)

/** 解密敏感字段 */
export const decryptSensitive = (data: { cipherText: string; secretKey: string }) =>
  request.post<string>("/api/decryptSensitive", data)

/** 通用文件上传 */
export const uploadApi = (data: FormData, config?: AxiosRequestConfig) =>
  request.post<UploadResult>("/api/upload", data, config)
