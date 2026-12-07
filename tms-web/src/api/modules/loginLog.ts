import type { LoginLogDetail, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { LoginLogDetail }

/** 登录日志 API */
export default {
  /** 登录日志分页列表 */
  getLoginLogList: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/log/pageQuery", data),
  /** 登录日志详情 */
  getLoginLogDetail: (params: { infoId: number | string }) =>
    request.get<LoginLogDetail>("/api/log/detail", { params }),
  /** 删除登录日志 */
  deleteLoginLog: (data: { infoIds: (number | string)[] }) =>
    request.post<void>("/api/log/delete", data),
  /** 清理登录日志；传入 days 时只删该天数之前的记录，不传则清空 */
  cleanLoginLog: (data?: { days?: number }) => request.post<void>("/api/log/clean", data ?? {}),
}
