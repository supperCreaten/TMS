/** 运单状态（与后端 TabulationStatus 一致） */
export const WaybillStatus = {
  PendingDispatch: "pending_dispatch",
  PendingDepart: "pending_depart",
  InTransit: "in_transit",
  Signed: "signed",
  Canceled: "canceled",
  Exception: "exception",
} as const

export type WaybillStatusCode = (typeof WaybillStatus)[keyof typeof WaybillStatus]

export const WAYBILL_STATUS_LABEL: Record<WaybillStatusCode, string> = {
  [WaybillStatus.PendingDispatch]: "待派车",
  [WaybillStatus.PendingDepart]: "待发车",
  [WaybillStatus.InTransit]: "运输中",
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

/** 历史：已签收 / 已取消 */
export const WAYBILL_HISTORY_STATUSES: WaybillStatusCode[] = [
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
  [WaybillStatus.Signed]: "#22C55E",
  [WaybillStatus.Canceled]: "#9CA3AF",
  [WaybillStatus.Exception]: "#EF4444",
}

export function getWaybillStatusLabel(status?: string, fallbackText?: string) {
  if (fallbackText) return fallbackText
  if (!status) return "—"
  return WAYBILL_STATUS_LABEL[status as WaybillStatusCode] ?? status
}

export function getWaybillStatusColor(status?: string) {
  if (!status) return "#9CA3AF"
  return WAYBILL_STATUS_COLOR[status as WaybillStatusCode] ?? "#9CA3AF"
}

/** 运单关联的订单信息（联查 tms_order） */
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
  expectArriveTime?: string
  customerQuote?: number | string
  /** 预计运输里程（公里） */
  estimatedMileage?: number | string
  orderStatus?: string
  transportType?: string
  remark?: string
}

export type WaybillItem = {
  waybillId: number | string
  waybillNo?: string
  orderId?: number | string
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
  cargoName?: string
  cargoQuantity?: number | string
  cargoWeight?: number | string
  remark?: string
  createBy?: string
  createTime?: string
  /** 关联订单 */
  order?: WaybillOrderInfo
}

export type WaybillDetail = WaybillItem
