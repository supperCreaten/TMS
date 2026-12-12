import type { AxiosRequestConfig } from "axios"
import type { DriverDetail, ImportCommitResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { DriverDetail } from "@/interface"

/** 司机分页列表 */
export const driverPageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/driver/pageQuery", data)

/** 新增司机 */
export const insertDriver = (data: Record<string, unknown>) => request.post<void>("/api/driver/insert", data)

/** 修改司机 */
export const updateDriver = (data: Record<string, unknown>) => request.post<void>("/api/driver/update", data)

/** 司机详情 */
export const getDriverDetail = (id: string | number) => request.post<DriverDetail>(`/api/driver/queryById/${id}`)

/** 删除司机 */
export const deleteDriver = (data: Array<string | number>) => request.post<void>("/api/driver/delete", data)

/** 导入司机 */
export const importDriver = (data: FormData, config?: AxiosRequestConfig) =>
  request.post<ImportCommitResult>("/api/driver/import", data, {
    headers: { "Content-Type": "multipart/form-data" },
    ...config,
  })

/** 下载司机导入模板 */
export const downloadDriverImportTemplate = () =>
  request.post<Blob>("/api/driver/importTemplate", {}, { responseType: "blob" })

/** 导出司机 */
export const exportDriver = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/driver/export", data, { responseType: "blob" })

/** 资质认证通过 */
export const approveDriverCert = (id: string | number) =>
  request.post<void>(`/api/driver/cert/approve/${id}`)

/** 资质认证驳回 */
export const rejectDriverCert = (data: { driverId: string | number; rejectReason: string }) =>
  request.post<void>("/api/driver/cert/reject", data)
