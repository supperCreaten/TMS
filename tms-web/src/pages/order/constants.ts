import { CargoRow, CargoTotals, OrderCargoItem, OrderWizardState, TableFieldRule } from "@/interface"
import { ColProps } from "tdesign-react"
import NP from "number-precision"
import { formartPositiveInteger, trimTrailingZeros } from "@/utils/format/decimal"
/** 订单相关字典编码（与 sql/tms_order_dict_seed.sql 一致） */
export const ORDER_DICT = {
  orderSource: "tms_order_source",
  transportType: "tms_transport_type",
  cargoType: "tms_cargo_type",
  cargoUnit: "tms_cargo_unit",
  vehicleType: "tms_vehicle_type",
  vehicleLength: "tms_vehicle_length",
} as const

/** 订单状态 Tag 主题（与后端 OrderStatus 枚举 code 一致） */
export const ORDER_STATUS_TAG_THEME = {
  pending_accept: "warning", // 待接单
  accepted: "primary", // 已接单
  pending_depart: "primary", // 待发车
  in_transit: "primary", // 运输中
  signed: "success", // 已签收
  completed: "success", // 已完成
  rejected: "danger", // 已拒绝
  canceled: "default", // 已取消
  exception: "danger", // 异常
} as const

export type OrderStatusCode = keyof typeof ORDER_STATUS_TAG_THEME

/** TDesign 12 栅格：xl 一行 3，md 一行 2，更小屏一行 1；地址始终整行 */
export const PARTY_COL: ColProps = { xl: 4, md: 6, sm: 12, xs: 12 }
export const ADDRESS_COL: ColProps = { xl: 12, md: 12, sm: 12, xs: 12 }

/** 货物表虚拟滚动：超过阈值才启用；行高兼容货物名称多行 */
export const CARGO_TABLE_SCROLL = {
  type: "virtual" as const,
  threshold: 20,
  rowHeight: 72,
  isFixedRowHeight: false,
  bufferSize: 10,
}
export const EMPTY_CARGO_TOTALS: CargoTotals = { quantity: 0, weight: 0, vehicleCount: 0 }
export const initialOrderWizardState: OrderWizardState = {
  cargoTotals: EMPTY_CARGO_TOTALS,
  loading: false,
  submitting: false,
  sendAreaList: [],
  receiverAreaList: [],
}

/** 货物表数据校验规则（校验 getDataSource，不改行内样式） */
export const CARGO_TABLE_RULES: TableFieldRule<CargoRow>[] = [
  { field: "cargoName", required: "货物名称不能为空" },
  { field: "cargoType", required: "货物类型不能为空" },
  {
    field: "quantity",
    required: "数量不能为空",
    validator: (value) => {
      if (value == null || value === "") return undefined
      return formartPositiveInteger(String(value)) === String(value) ? undefined : "数量不能为空"
    },
  },
  { field: "unit", required: "单位不能为空" },
  { field: "vehicleType", required: "车辆类型不能为空" },
  { field: "vehicleLength", required: "车辆长度不能为空" },
  {
    field: "vehicleCount",
    required: "用车数量不能为空",
    validator: (value) => {
      if (value == null || value === "") return undefined
      return formartPositiveInteger(String(value)) === String(value) ? undefined : "用车数量须为正整数"
    },
  },
]
export function getOrderStatusTagTheme(status?: string) {
  if (!status) return "default" as const
  return ORDER_STATUS_TAG_THEME[status as OrderStatusCode] ?? ("default" as const)
}

export function toCargoRow(item: OrderCargoItem): CargoRow {
  return {
    id: item.cargoId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    cargoName: item?.cargoName || "",
    cargoType: item?.cargoType || "",
    cargoTypeText: item?.cargoTypeText || "",
    quantity: item?.quantity || "",
    unit: item?.unit || "",
    unitText: item?.unitText || "",
    weight: item?.weight || "",
    vehicleType: item?.vehicleType || "",
    vehicleTypeText: item?.vehicleTypeText || "",
    vehicleLength: item?.vehicleLength || "",
    vehicleCount: item?.vehicleCount || "",
  }
}

function sumCargoField(rows: CargoRow[], field: "quantity" | "weight" | "vehicleCount") {
  return rows.reduce((acc, row) => {
    const raw = row[field]
    if (raw == null || raw === "") return acc
    const n = Number(raw)
    if (!Number.isFinite(n)) return acc
    return NP.plus(acc, n)
  }, 0)
}

export function calcCargoTotals(rows: CargoRow[]): CargoTotals {
  return {
    quantity: sumCargoField(rows, "quantity"),
    weight: sumCargoField(rows, "weight"),
    vehicleCount: sumCargoField(rows, "vehicleCount"),
  }
}

export function formatCargoTotal(value: number, decimalPlaces?: number) {
  if (!Number.isFinite(value) || value === 0) return "0"
  if (decimalPlaces == null) return String(NP.round(value, 0))
  return trimTrailingZeros(NP.round(value, decimalPlaces).toFixed(decimalPlaces)) || "0"
}
export function createEmptyCargoRow(): CargoRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    cargoName: "",
    cargoType: "",
    quantity: "",
    unit: "",
    weight: "",
    vehicleType: "",
    vehicleLength: "",
    vehicleCount: "",
  }
}