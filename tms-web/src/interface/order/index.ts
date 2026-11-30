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
  vehicleType?: string
  vehicleTypeText?: string
  vehicleLength?: string
  vehicleCount?: string
}

/** 订单详情（扁平字段 + 货物明细） */
export type OrderDetail = Record<string, unknown> & {
  cargoList?: OrderCargoItem[]
}

/** 订单列表行 */
export interface OrderRow {
  orderId: number
  orderNo?: string
  waybillNo?: string
  origin?: string[]
  originText?: string[]
  destination?: string[]
  destinationText?: string[]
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
  orderSource?: string
  orderSourceText?: string
  remark?: string
  createBy?: string
  createTime?: string
}

/** 货物信息行（向导可编辑表） */
export interface CargoRow {
  id: string
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  quantity?: string
  unit?: string
  unitText?: string
  weight?: string
  vehicleType?: string
  vehicleTypeText?: string
  vehicleLength?: string
  vehicleCount?: string
}

export interface CargoTotals {
  quantity: number
  weight: number
  vehicleCount: number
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