import type { FormConfig } from "@/interface/form"
import type { FormInstanceFunctions } from "tdesign-react"
import { PageType } from "../common"

/** 订单货物明细（后端字段为 cargoId） */
export interface OrderCargoItem {
  cargoId?: string
  id?: string | number
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  quantity?: string
  unit?: string
  unitText?: string
  weight?: string
  /** 到货确认 pending/delivered/confirmed */
  receiveStatus?: string
  receiveStatusText?: string
  deliveredTime?: string
  confirmedTime?: string
}

/** 订单详情（扁平字段 + 货物明细） */
export interface OrderDetail extends Partial<OrderRow> {
  cargoList?: OrderCargoItem[]
  orderTime?: string
}

/** 接单 / 取消接单结果 */
export interface OrderTakeResult {
  successOrderNos?: string[]
  alreadyAcceptedOrderNos?: string[]
  skippedOrderNos?: string[]
  message?: string
}

/** 订单列表行 */
export interface OrderRow {
  orderId: number
  orderNo?: string
  waybillNo?: string
  origin?: string[]
  originText?: string[]
  /** 始发省/市/区文本（详情接口返回） */
  originProvinceText?: string
  originCityText?: string
  originDistrictText?: string
  destination?: string[]
  destinationText?: string[]
  /** 目的省/市/区文本（详情接口返回） */
  destinationProvinceText?: string
  destinationCityText?: string
  destinationDistrictText?: string
  customerId?: number | string
  customerName?: string
  carrierId?: number | string
  carrierName?: string
  takeOrderTime?: string
  orderStatus?: string
  orderStatusText?: string
  senderName?: string
  senderPhone?: string
  senderAddress?: string
  receiverName?: string
  receiverPhone?: string
  receiverAddress?: string
  expectArriveTime?: string
  transportType?: string
  transportTypeText?: string
  cargoType?: string
  totalQuantity?: number
  totalWeight?: number
  customerQuote?: number
  /** 预计运输里程（公里） */
  estimatedMileage?: number
  schedulingMethod?: string
  loadTime?: string
  grabQuote?: number
  grabSettleType?: string
  driverRemark?: string
  grabPublishTime?: string
  cargoName?: string
  orderSource?: string
  orderSourceText?: string
  remark?: string
  createBy?: string
  createTime?: string
}

/** 货物信息行（向导可编辑表） */
export interface CargoRow {
  id: string
  cargoId?: string
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  quantity?: string
  unit?: string
  unitText?: string
  weight?: string
  receiveStatus?: string
  receiveStatusText?: string
  deliveredTime?: string
  confirmedTime?: string
}

export interface CargoTotals {
  quantity: number
  weight: number
}

export type PartyVariant = "sender" | "receiver"

export interface PartyInfoCardProps {
  variant: PartyVariant
  formConfig: FormConfig[]
  form: FormInstanceFunctions
  className?: string
  mode?: PageType
}
export type OrderWizardState = {
  cargoTotals: CargoTotals
  loading: boolean
  submitting: boolean
  sendAreaList: string[]
  receiverAreaList: string[]
}