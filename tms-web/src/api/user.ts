import type { TablePageResult, UserAvatarResult, UserDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { UserDetail, UserAvatarResult } from "@/interface"

/** 用户分页列表 */
export const getUserList = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/user/pageQuery", data)

/** 用户详情 */
export const getUserDetail = (params: { userId: number | string }) =>
  request.get<UserDetail>("/api/user/detail", { params })

/** 新增用户 */
export const insertUser = (data: Record<string, unknown>) => request.post<void>("/api/user/insert", data)

/** 修改用户 */
export const updateUser = (data: Record<string, unknown>) => request.post<void>("/api/user/update", data)

/** 修改用户状态 */
export const updateUserStatus = (data: Record<string, unknown>) => request.post<void>("/api/user/updateStatus", data)

/** 重置用户密码 */
export const resetUserPassword = (data: Record<string, unknown>) =>
  request.post<void>("/api/user/resetPassword", data)

/** 用户角色授权 */
export const authUserRole = (data: Record<string, unknown>) => request.post<void>("/api/user/authRole", data)

/** 删除用户 */
export const deleteUser = (params: { userId: number | string }) =>
  request.get<void>("/api/user/delete", { params })

/** 上传用户头像 */
export const uploadUserAvatar = (data: FormData) => request.post<UserAvatarResult>("/api/user/avatar", data)
