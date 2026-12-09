import type { ConsignmentRow, ConsignmentSignDetail, ConsignmentSignReq } from "@/interface/contract/consignment"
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
export const getCsgnContractDetail = (id: string) =>
  request.post<ConsignmentRow>(`/api/csgnContract/queryById/${id}`)

/**
 * 托运合同签署页聚合详情。
 * @param id 合同主键
 * @returns 摘要 / 货物 / 双方签署状态；服务端可能顺带生成首份 PDF
 */
export const getCsgnContractSignDetail = (id: string) =>
  request.post<ConsignmentSignDetail>(`/api/csgnContract/querySignDetail/${id}`)

/**
 * 预览合同 PDF（优先读服务端已落库文件）。
 * @param id 合同主键
 * @returns Blob：成功为 application/pdf；业务失败时可能仍是 JSON 错误体，调用方需按 type 判断
 */
export const previewCsgnContractPdf = (id: string) =>
  request.post<Blob>(`/api/csgnContract/previewPdf/${id}`, {}, { responseType: "blob", timeout: 60_000 })

/**
 * 甲/乙方电子签署。
 * @param data 合同ID、方别、签名 base64，乙方可选印章
 * @returns 签署后最新详情（含更新后的 pdfUrl / 状态）
 */
export const signCsgnContract = (data: ConsignmentSignReq) =>
  request.post<ConsignmentSignDetail>("/api/csgnContract/sign", data, { timeout: 60_000 })

/** 删除托运合同 */
export const deleteCsgnContract = (data: Array<string | number>) =>
  request.post<void>("/api/csgnContract/delete", data)

/** 导出托运合同 */
export const exportCsgnContract = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/csgnContract/export", data, { responseType: "blob" })
