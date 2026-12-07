import type { AxiosRequestConfig } from "axios"
import type { ImportCommitResult, OrderCargoItem, OrderDetail, OrderTakeResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { OrderCargoItem, OrderDetail, OrderTakeResult }

/** 订单管理 API */
export default {
  /** 订单分页列表 */
  orderPageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/order/pageQuery", data),
  /** 新增订单 */
  insertOrder: (data: Record<string, unknown>) => request.post<void>("/api/order/insert", data),
  /** 修改订单 */
  updateOrder: (data: Record<string, unknown>) => request.post<void>("/api/order/update", data),
  /** 订单详情 */
  getOrderDetail: (id: string | number) => request.post<OrderDetail>(`/api/order/queryById/${id}`),
  /** 删除订单 */
  deleteOrder: (data: Array<string | number>) => request.post<void>("/api/order/delete", data),
  /** 接单或取消接单 */
  takeOrder: (type: "take" | "cancel", data: Array<string | number>) =>
    request.post<OrderTakeResult>(`/api/order/takeOrder/${type}`, data, ),
  /** 调度本公司车辆生成运单 */
  dispatchVehiclesOrder: (data: Record<string, unknown>) =>
    request.post<OrderTakeResult>("/api/order/dispatchVehicles", data),
  /** 查询已被待发车、运输中运单占用的司机主键 */
  occupiedDriverIds: () => request.post<Array<string | number>>("/api/order/occupiedDriverIds", {}),
  /** 可派司机分页（空闲且无占用运单） */
  availableDrivers: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/order/availableDrivers", data),
  /** 导入订单 */
  importOrder: (data: FormData, config?: AxiosRequestConfig) =>
    request.post<ImportCommitResult>("/api/order/import", data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  /** 下载订单导入模板 */
  downloadOrderImportTemplate: () => request.post<Blob>("/api/order/importTemplate", {}, { responseType: "blob" }),
  /** 导出订单 */
  exportOrder: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/order/export", data, { responseType: "blob" }),
}
