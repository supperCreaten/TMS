import { http } from "../utils/http"

export type HallCargoLine = {
  cargoId?: number | string
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  quantity?: number | string
  unit?: string
  unitText?: string
  weight?: number | string
  reqVehicleType?: string
  reqVehicleLength?: string
}

export type HallCargoItem = {
  orderId: string | number
  orderNo?: string
  transportType?: string
  transportTypeText?: string
  originProvinceText?: string
  originCityText?: string
  destinationProvinceText?: string
  destinationCityText?: string
  /** 后端序列化的始发地文案数组 [省, 市, 区] */
  originText?: string[]
  /** 后端序列化的目的地文案数组 [省, 市, 区] */
  destinationText?: string[]
  senderName?: string
  senderPhone?: string
  senderAddress?: string
  receiverName?: string
  receiverPhone?: string
  receiverAddress?: string
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  totalQuantity?: number | string
  totalWeight?: number | string
  grabQuote?: number | string
  estimatedMileage?: number | string
  loadTime?: string
  expectArriveTime?: string
  driverRemark?: string
  grabSettleType?: string
  grabPublishTime?: string
  carrierName?: string
  remark?: string
  /** 需求车型（列表摘要） */
  reqVehicleType?: string
  /** 需求车长（列表摘要） */
  reqVehicleLength?: string
  /** 货物条数 */
  cargoCount?: number
  cargoList?: HallCargoLine[]
}

export type HallPageResult = {
  rows: HallCargoItem[]
  total?: number
}

export type HallPageQuery = {
  pageNum: number
  pageSize: number
  transportType?: string
  /** 始发地关键字（城市名等） */
  origin?: string
  /** 目的地关键字 */
  destination?: string
  /** 货物类型（字典 tms_cargo_type） */
  cargoType?: string
  /** 需求车长（字典 tms_vehicle_length） */
  reqVehicleLength?: string
  /** 报价排序：asc / desc */
  quoteSort?: "asc" | "desc"
}

/** 货源大厅分页 */
export async function queryHallPage(data: HallPageQuery) {
  return http.post<HallPageResult>("/order/hall/pageQuery", data, {
    auth: true,
    showLoading: false,
  })
}

/** 货源大厅详情 */
export async function getHallOrderDetail(orderId: string | number) {
  return http.post<HallCargoItem>(`/order/hall/queryById/${orderId}`, {}, {
    auth: true,
    showLoading: true,
  })
}

/** 司机抢单 */
export async function grabHallOrder(orderId: string | number) {
  return http.post<void>("/order/hall/grab", { orderId }, { auth: true, showLoading: true })
}
