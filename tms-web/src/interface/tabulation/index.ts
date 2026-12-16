export {
  TabulationStatus,
  TABULATION_STATUS_LABEL,
  TABULATION_STATUS_OPTIONS,
  TABULATION_STATUS_TABS,
  getTabulationStatusLabel,
} from "./status"

/** 运单货物明细（联查订单货物） */
export interface TabulationCargoItem {
  cargoId?: number | string
  orderId?: number | string
  sortNum?: number
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  quantity?: number | string
  unit?: string
  unitText?: string
  weight?: number | string
  vehicleId?: string
  waybillId?: number | string
  reqVehicleType?: string
  reqVehicleLength?: string
  /** 到货确认 pending/delivered/confirmed */
  receiveStatus?: string
  receiveStatusText?: string
  deliveredTime?: string
  confirmedTime?: string
}

/** 运单列表行：入库仅 orderId/driverId，展示字段由 LEFT JOIN 扁平填充 */
export interface TabulationRow {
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
  cargoList?: TabulationCargoItem[]
  remark?: string
  createBy?: string
  createTime?: string
}

/** 运单详情 */
export type TabulationDetail = TabulationRow
