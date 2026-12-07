import type { ConsignmentRow } from "@/interface/contract/consignment"
import type { TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

/** 托运合同分页列表 */
export const csgnContractPageQuery = <T extends TableRowData = ConsignmentRow>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/csgnContract/pageQuery", data)

/** 新增托运合同 */
export const insertCsgnContract = (data: Record<string, unknown>) =>
  request.post<void>("/api/csgnContract/insert", data)

/** 修改托运合同 */
export const updateCsgnContract = (data: Record<string, unknown>) =>
  request.post<void>("/api/csgnContract/update", data)

/** 托运合同详情 */
export const getCsgnContractDetail = (id: string | number) =>
  request.post<ConsignmentRow>(`/api/csgnContract/queryById/${id}`)

/** 删除托运合同 */
export const deleteCsgnContract = (data: Array<string | number>) =>
  request.post<void>("/api/csgnContract/delete", data)

/** 导出托运合同 */
export const exportCsgnContract = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/csgnContract/export", data, { responseType: "blob" })
