import type { AxiosRequestConfig } from "axios"
import type { DriverDetail, ImportCommitResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { DriverDetail } from "@/interface"

/** 司机管理 API */
export default {
  /** 司机分页列表 */
  driverPageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/driver/pageQuery", data),
  /** 新增司机 */
  insertDriver: (data: Record<string, unknown>) => request.post<void>("/api/driver/insert", data),
  /** 修改司机 */
  updateDriver: (data: Record<string, unknown>) => request.post<void>("/api/driver/update", data),
  /** 司机详情 */
  getDriverDetail: (id: string | number) => request.post<DriverDetail>(`/api/driver/queryById/${id}`),
  /** 删除司机 */
  deleteDriver: (data: Array<string | number>) => request.post<void>("/api/driver/delete", data),
  /** 导入司机 */
  importDriver: (data: FormData, config?: AxiosRequestConfig) =>
    request.post<ImportCommitResult>("/api/driver/import", data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  /** 下载司机导入模板 */
  downloadDriverImportTemplate: () =>
    request.post<Blob>("/api/driver/importTemplate", {}, { responseType: "blob" }),
  /** 导出司机 */
  exportDriver: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/driver/export", data, { responseType: "blob" }),
}
