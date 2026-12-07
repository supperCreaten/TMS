import type { DeptDetail } from "@/interface"
import request from "@/utils/service"

export type { DeptDetail } from "@/interface"

/** 部门管理 API */
export default {
  /** 部门树或列表查询 */
  getDepts: <T = Record<string, unknown>>(data?: Record<string, unknown>) =>
    request.post<T[]>("/api/dept/pageQuery", data ?? {}),
  /** 部门详情 */
  getDeptDetail: (params: { deptId: number | string }) =>
    request.get<DeptDetail>("/api/dept/detail", { params }),
  /** 新增部门 */
  insertDept: (data: Record<string, unknown>) => request.post<void>("/api/dept/insert", data),
  /** 修改部门 */
  updateDept: (data: Record<string, unknown>) => request.post<void>("/api/dept/update", data),
  /** 删除部门 */
  deleteDept: (params: { deptId: number | string }) =>
    request.get<void>("/api/dept/delete", { params }),
}
