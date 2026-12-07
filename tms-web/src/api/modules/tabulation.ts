import type { TablePageResult, TabulationDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { TabulationDetail }

/** 运单列表 API */
export default {
  /** 运单分页列表 */
  tabulationPageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/waybill/tabulation/pageQuery", data),
  /** 新增运单 */
  insertTabulation: (data: Record<string, unknown>) =>
    request.post<void>("/api/waybill/tabulation/insert", data),
  /** 修改运单 */
  updateTabulation: (data: Record<string, unknown>) =>
    request.post<void>("/api/waybill/tabulation/update", data),
  /** 运单详情 */
  getTabulationDetail: (id: string | number) =>
    request.post<TabulationDetail>(`/api/waybill/tabulation/queryById/${id}`),
  /** 删除运单 */
  deleteTabulation: (data: Array<string | number>) =>
    request.post<void>("/api/waybill/tabulation/delete", data),
  /** 导出运单 */
  exportTabulation: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/waybill/tabulation/export", data, { responseType: "blob" }),
}
