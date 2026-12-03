import type { ConsignmentRow } from "@/interface/contract/consignment"
import type { TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export default {
  csgnContractPageQuery: <T extends TableRowData = ConsignmentRow>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/csgnContract/pageQuery", data),
  insertCsgnContract: (data: Record<string, unknown>) =>
    request.post<void>("/api/csgnContract/insert", data),
  updateCsgnContract: (data: Record<string, unknown>) =>
    request.post<void>("/api/csgnContract/update", data),
  getCsgnContractDetail: (id: string | number) =>
    request.post<ConsignmentRow>(`/api/csgnContract/queryById/${id}`),
  deleteCsgnContract: (data: Array<string | number>) =>
    request.post<void>("/api/csgnContract/delete", data),
  exportCsgnContract: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/csgnContract/export", data, { responseType: "blob" }),
}
