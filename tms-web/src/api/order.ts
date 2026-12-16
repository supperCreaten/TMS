import type { AxiosRequestConfig } from "axios"
import type { ImportCommitResult, OrderCargoItem, OrderDetail, OrderTakeResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { OrderCargoItem, OrderDetail, OrderTakeResult }

/** 订单分页列表 */
export const orderPageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/order/pageQuery", data)

/** 新增订单 */
export const insertOrder = (data: Record<string, unknown>) => request.post<void>("/api/order/insert", data)

/** 修改订单 */
export const updateOrder = (data: Record<string, unknown>) => request.post<void>("/api/order/update", data)

/** 订单详情 */
export const getOrderDetail = (id: string | number) => request.post<OrderDetail>(`/api/order/queryById/${id}`)

/** 删除订单 */
export const deleteOrder = (data: Array<string | number>) => request.post<void>("/api/order/delete", data)

/** 接单或取消接单 */
export const takeOrder = (type: "take" | "cancel", data: Array<string | number>) =>
  request.post<OrderTakeResult>(`/api/order/takeOrder/${type}`, data, )

/** 调度本公司车辆生成运单 */
export const dispatchVehiclesOrder = (data: Record<string, unknown>) =>
  request.post<OrderTakeResult>("/api/order/dispatchVehicles", data)

/** 发布社会抢单 */
export const publishGrabOrder = (data: Record<string, unknown>) =>
  request.post<void>("/api/order/publishGrab", data)

/** 查询已被待发车、运输中运单占用的司机主键 */
export const occupiedDriverIds = () => request.post<Array<string | number>>("/api/order/occupiedDriverIds", {})

/** 可派司机分页（空闲且无占用运单） */
export const availableDrivers = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/order/availableDrivers", data)

/** 导入订单 */
export const importOrder = (data: FormData, config?: AxiosRequestConfig) =>
  request.post<ImportCommitResult>("/api/order/import", data, {
    headers: { "Content-Type": "multipart/form-data" },
    ...config,
  })

/** 下载订单导入模板 */
export const downloadOrderImportTemplate = () => request.post<Blob>("/api/order/importTemplate", {}, { responseType: "blob" })

/** 导出订单 */
export const exportOrder = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/order/export", data, { responseType: "blob" })

/** 客户确认收货（按货物；cargoIds 为空则确认全部待确认） */
export const confirmReceiveOrder = (data: { orderId: string | number; cargoIds?: Array<string | number> }) =>
  request.post<OrderDetail>("/api/order/confirmReceive", data)
