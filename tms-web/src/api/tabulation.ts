import type { TablePageResult, TabulationDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { TabulationDetail }

/** 运单分页列表 */
export const tabulationPageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/waybill/tabulation/pageQuery", data)

/** 新增运单 */
export const insertTabulation = (data: Record<string, unknown>) =>
  request.post<void>("/api/waybill/tabulation/insert", data)

/** 修改运单 */
export const updateTabulation = (data: Record<string, unknown>) =>
  request.post<void>("/api/waybill/tabulation/update", data)

/** 运单详情 */
export const getTabulationDetail = (id: string | number) =>
  request.post<TabulationDetail>(`/api/waybill/tabulation/queryById/${id}`)

/** 删除运单 */
export const deleteTabulation = (data: Array<string | number>) =>
  request.post<void>("/api/waybill/tabulation/delete", data)

/** 导出运单 */
export const exportTabulation = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/waybill/tabulation/export", data, { responseType: "blob" })
