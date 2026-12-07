import type { TablePageResult, UserProfileDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { UserProfileDetail }

/** 用户档案 API */
export default {
  /** 用户档案分页列表 */
  pageQueryProfile: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/service/userProfile/pageQuery", data),
  /** 新增用户档案 */
  insertProfile: (id: string, data: Record<string, unknown>) =>
    request.post<void>(`/api/service/userProfile/insert/${id}`, data),
  /** 修改用户档案 */
  updateProfile: (id: string, data: Record<string, unknown>) =>
    request.post<void>(`/api/service/userProfile/update/${id}`, data),
  /** 用户档案详情 */
  queryByIdProfile: (id: string, data: string) =>
    request.post<UserProfileDetail>(`/api/service/userProfile/queryById/${id}`, data),
  /** 删除用户档案 */
  deleteProfile: (data: Record<string, unknown>) =>
    request.post<void>("/api/service/userProfile/delete", data),
}
