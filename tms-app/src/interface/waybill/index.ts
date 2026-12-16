/** 运单状态（与后端 TabulationStatus 一致） */
export const WaybillStatus = {
  PendingDispatch: "pending_dispatch",
  PendingDepart: "pending_depart",
  InTransit: "in_transit",
  PendingConfirm: "pending_confirm",
  Signed: "signed",
  Canceled: "canceled",
  Exception: "exception",
} as const

export type WaybillStatusCode = (typeof WaybillStatus)[keyof typeof WaybillStatus]

/** @deprecated 状态中文由后端 waybillStatusText 回显，勿再前端映射 */
export const WAYBILL_STATUS_LABEL: Record<WaybillStatusCode, string> = {
  [WaybillStatus.PendingDispatch]: "待派车",
  [WaybillStatus.PendingDepart]: "待发车",
  [WaybillStatus.InTransit]: "运输中",
  [WaybillStatus.PendingConfirm]: "待客户确认",
  [WaybillStatus.Signed]: "已签收",
  [WaybillStatus.Canceled]: "已取消",
  [WaybillStatus.Exception]: "异常",
}

/** 进行中：待派车 / 待发车 / 运输中 / 异常 */
export const WAYBILL_ACTIVE_STATUSES: WaybillStatusCode[] = [
  WaybillStatus.PendingDispatch,
  WaybillStatus.PendingDepart,
  WaybillStatus.InTransit,
  WaybillStatus.Exception,
]

/** 历史：待客户确认 / 已签收 / 已取消（司机送达后进历史） */
export const WAYBILL_HISTORY_STATUSES: WaybillStatusCode[] = [
  WaybillStatus.PendingConfirm,
  WaybillStatus.Signed,
  WaybillStatus.Canceled,
]

/** 司机端列表：进行中 / 历史订单 */
export const WAYBILL_FILTER_TABS = [
  { label: "进行中", value: "active" as const, statuses: WAYBILL_ACTIVE_STATUSES },
  { label: "历史订单", value: "history" as const, statuses: WAYBILL_HISTORY_STATUSES },
] as const

export type WaybillFilterValue = (typeof WAYBILL_FILTER_TABS)[number]["value"]

export function getWaybillFilterStatuses(filter: WaybillFilterValue): WaybillStatusCode[] {
  const tab = WAYBILL_FILTER_TABS.find((item) => item.value === filter)
  return tab ? [...tab.statuses] : [...WAYBILL_ACTIVE_STATUSES]
}

/** 与 theme/colors 对齐的状态色 */
export const WAYBILL_STATUS_COLOR: Record<WaybillStatusCode, string> = {
  [WaybillStatus.PendingDispatch]: "#F59E0B",
  [WaybillStatus.PendingDepart]: "#F59E0B",
  [WaybillStatus.InTransit]: "#4A74F5",
  [WaybillStatus.PendingConfirm]: "#F59E0B",
  [WaybillStatus.Signed]: "#22C55E",
  [WaybillStatus.Canceled]: "#9CA3AF",
  [WaybillStatus.Exception]: "#EF4444",
}

/** 展示用：优先后端 waybillStatusText */
export function getWaybillStatusLabel(_status?: string, statusText?: string) {
  if (statusText) return statusText
  return "—"
}

export function getWaybillStatusColor(status?: string) {
  if (!status) return "#9CA3AF"
  return WAYBILL_STATUS_COLOR[status as WaybillStatusCode] ?? "#9CA3AF"
}

/** 运单关联的订单信息（LEFT JOIN tms_order） */
export type WaybillOrderInfo = {
  orderId?: number | string
  orderNo?: string
  customerId?: number | string
  customerName?: string
  senderName?: string
  senderPhone?: string
  originText?: string[]
  destinationText?: string[]
  senderAddress?: string
  receiverName?: string
  receiverPhone?: string
  destinationProvinceText?: string
  destinationCityText?: string
  destinationDistrictText?: string
  receiverAddress?: string
  loadTime?: string
  expectArriveTime?: string
  customerQuote?: number | string
  grabQuote?: number | string
  grabSettleType?: string
  driverRemark?: string
  estimatedMileage?: number | string
  orderStatus?: string
  transportType?: string
  transportTypeText?: string
  remark?: string
}

export type WaybillCargoLine = {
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

/** 运单：入库 orderId/driverId；订单/司机/车辆/货物由联查或服务填充 */
export type WaybillItem = {
  waybillId: number | string
  waybillNo?: string
  orderId?: number | string
  driverId?: number | string
  orderNo?: string
  waybillStatus?: string
  waybillStatusText?: string
  transportLimitHours?: number | string
  actualShipTime?: string
  actualReceiveTime?: string
  userId?: number | string
  driverName?: string
  driverPhone?: string
  plateNo?: string
  vehicleId?: number | string
  cargoName?: string
  cargoQuantity?: number | string
  cargoWeight?: number | string
  cargoList?: WaybillCargoLine[]
  remark?: string
  createBy?: string
  createTime?: string
  order?: WaybillOrderInfo
}

export type WaybillDetail = WaybillItem
