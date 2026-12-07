import type { AxiosRequestConfig } from "axios"
import type { CarrierDetail, ImportCommitResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { CarrierDetail } from "@/interface"

/** 承运商分页列表 */
export const carrierPageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/carrier/pageQuery", data)

/** 新增承运商 */
export const insertCarrier = (data: Record<string, unknown>) => request.post<void>("/api/carrier/insert", data)

/** 修改承运商 */
export const updateCarrier = (data: Record<string, unknown>) => request.post<void>("/api/carrier/update", data)

/** 承运商详情 */
export const getCarrierDetail = (id: string | number) => request.post<CarrierDetail>(`/api/carrier/queryById/${id}`)

/** 删除承运商 */
export const deleteCarrier = (data: Array<string | number>) => request.post<void>("/api/carrier/delete", data)

/** 导入承运商 */
export const importCarrier = (data: FormData, config?: AxiosRequestConfig) =>
  request.post<ImportCommitResult>("/api/carrier/import", data, {
    headers: { "Content-Type": "multipart/form-data" },
    ...config,
  })

/** 下载承运商导入模板 */
export const downloadCarrierImportTemplate = () =>
  request.post<Blob>("/api/carrier/importTemplate", {}, { responseType: "blob" })

/** 导出承运商 */
export const exportCarrier = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/carrier/export", data, { responseType: "blob" })
