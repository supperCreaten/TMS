import { http } from "../utils/http"

export type HallCargoItem = {
  orderId: string | number
  orderNo?: string
  transportType?: string
  transportTypeText?: string
  originProvinceText?: string
  originCityText?: string
  destinationProvinceText?: string
  destinationCityText?: string
  senderAddress?: string
  receiverAddress?: string
  cargoName?: string
  cargoType?: string
  totalWeight?: number | string
  grabQuote?: number | string
  estimatedMileage?: number | string
  loadTime?: string
  driverRemark?: string
  grabSettleType?: string
  grabPublishTime?: string
}

export type HallPageResult = {
  rows: HallCargoItem[]
  total?: number
}

export type HallPageQuery = {
  pageNum: number
  pageSize: number
  transportType?: string
}

/** 货源大厅分页 */
export async function queryHallPage(data: HallPageQuery) {
  return http.post<HallPageResult>("/order/hall/pageQuery", data, { auth: true })
}

/** 司机抢单 */
export async function grabHallOrder(orderId: string | number) {
  return http.post<void>("/order/hall/grab", { orderId }, { auth: true })
}
