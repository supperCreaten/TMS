import type { OperLogDetail, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { OperLogDetail }

/** 操作日志 API */
export default {
  /** 操作日志分页列表 */
  getOperLogList: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/operLog/pageQuery", data),
  /** 操作日志详情 */
  getOperLogDetail: (params: { operId: number | string }) =>
    request.get<OperLogDetail>("/api/operLog/detail", { params }),
  /** 删除操作日志 */
  deleteOperLog: (data: { operIds: (number | string)[] }) =>
    request.post<void>("/api/operLog/delete", data),
  /** 清理指定天数前的操作日志 */
  cleanOperLog: (data: { days: number }) => request.post<void>("/api/operLog/clean", data),
}
