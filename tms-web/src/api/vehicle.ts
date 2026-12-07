import type { AxiosRequestConfig } from "axios"
import type { ImportCommitResult, TablePageResult, VehicleDetail } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { VehicleDetail } from "@/interface"

/** 车辆分页列表 */
export const vehiclePageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/vehicle/pageQuery", data)

/** 新增车辆 */
export const insertVehicle = (data: Record<string, unknown>) => request.post<void>("/api/vehicle/insert", data)

/** 修改车辆 */
export const updateVehicle = (data: Record<string, unknown>) => request.post<void>("/api/vehicle/update", data)

/** 车辆详情 */
export const getVehicleDetail = (id: string | number) => request.post<VehicleDetail>(`/api/vehicle/queryById/${id}`)

/** 删除车辆 */
export const deleteVehicle = (data: Array<string | number>) => request.post<void>("/api/vehicle/delete", data)

/** 导入车辆 */
export const importVehicle = (data: FormData, config?: AxiosRequestConfig) =>
  request.post<ImportCommitResult>("/api/vehicle/import", data, {
    headers: { "Content-Type": "multipart/form-data" },
    ...config,
  })

/** 下载车辆导入模板 */
export const downloadVehicleImportTemplate = () =>
  request.post<Blob>("/api/vehicle/importTemplate", {}, { responseType: "blob" })

/** 导出车辆 */
export const exportVehicle = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/vehicle/export", data, { responseType: "blob" })
