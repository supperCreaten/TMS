export {
  TabulationStatus,
  TABULATION_STATUS_LABEL,
  TABULATION_STATUS_OPTIONS,
  TABULATION_STATUS_TABS,
  getTabulationStatusLabel,
} from "./status"

/** 运单列表行 */
export interface TabulationRow {
  waybillId: number | string
  waybillNo?: string
  orderId?: number | string
  orderNo?: string
  waybillStatus?: string
  waybillStatusText?: string
  transportLimitHours?: number | string
  actualShipTime?: string
  actualReceiveTime?: string
  /** 执行司机系统用户ID */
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
}

/** 运单详情 */
export type TabulationDetail = TabulationRow
