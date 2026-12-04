import type { TablePageResult, TabulationDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { TabulationDetail }

export default {
  tabulationPageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/waybill/tabulation/pageQuery", data),
  insertTabulation: (data: Record<string, unknown>) =>
    request.post<void>("/api/waybill/tabulation/insert", data),
  updateTabulation: (data: Record<string, unknown>) =>
    request.post<void>("/api/waybill/tabulation/update", data),
  getTabulationDetail: (id: string | number) =>
    request.post<TabulationDetail>(`/api/waybill/tabulation/queryById/${id}`),
  deleteTabulation: (data: Array<string | number>) =>
    request.post<void>("/api/waybill/tabulation/delete", data),
  exportTabulation: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/waybill/tabulation/export", data, { responseType: "blob" }),
}
