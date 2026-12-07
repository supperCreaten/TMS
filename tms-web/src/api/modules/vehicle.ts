import type { AxiosRequestConfig } from "axios"
import type { ImportCommitResult, TablePageResult, VehicleDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { VehicleDetail } from "@/interface"

/** 车辆管理 API */
export default {
  /** 车辆分页列表 */
  vehiclePageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/vehicle/pageQuery", data),
  /** 新增车辆 */
  insertVehicle: (data: Record<string, unknown>) => request.post<void>("/api/vehicle/insert", data),
  /** 修改车辆 */
  updateVehicle: (data: Record<string, unknown>) => request.post<void>("/api/vehicle/update", data),
  /** 车辆详情 */
  getVehicleDetail: (id: string | number) => request.post<VehicleDetail>(`/api/vehicle/queryById/${id}`),
  /** 删除车辆 */
  deleteVehicle: (data: Array<string | number>) => request.post<void>("/api/vehicle/delete", data),
  /** 导入车辆 */
  importVehicle: (data: FormData, config?: AxiosRequestConfig) =>
    request.post<ImportCommitResult>("/api/vehicle/import", data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  /** 下载车辆导入模板 */
  downloadVehicleImportTemplate: () =>
    request.post<Blob>("/api/vehicle/importTemplate", {}, { responseType: "blob" }),
  /** 导出车辆 */
  exportVehicle: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/vehicle/export", data, { responseType: "blob" }),
}
