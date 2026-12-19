import { CargoRow, CargoTotals, OrderCargoItem, OrderWizardState, TableFieldRule } from "@/interface"
import type { ColProps } from "tdesign-react"
import NP from "number-precision"
import { formartPositiveInteger, trimTrailingZeros } from "@/utils/format/decimal"
/** 订单相关字典编码（与 sql/tms_order_dict_seed.sql 一致） */
export const ORDER_DICT = {
  orderSource: "tms_order_source",
  transportType: "tms_transport_type",
  cargoType: "tms_cargo_type",
  cargoUnit: "tms_cargo_unit",
} as const

/** 订单状态 Tag 主题（与后端 OrderStatus 枚举 code 一致） */
export const ORDER_STATUS_TAG_THEME = {
  pending_accept: "warning", // 待接单
  accepted: "primary", // 已接单
  open_for_grab: "warning", // 待抢单
  pending_depart: "primary", // 待发车
  in_transit: "primary", // 运输中
  pending_confirm: "warning", // 待客户确认
  signed: "success", // 已签收
  completed: "success", // 已完成
  rejected: "danger", // 已拒绝
  canceled: "default", // 已取消
} as const
export type OrderStatusCode = keyof typeof ORDER_STATUS_TAG_THEME


export const ORDER_STATUS_TABS = [
  { label: "全部", value: "all" },
  { label: "待接单", value: "pending_accept" },
  { label: "已接单", value: "accepted" },
  { label: "待抢单", value: "open_for_grab" },
  { label: "待发车", value: "pending_depart" },
  { label: "运输中", value: "in_transit" },
  { label: "待客户确认", value: "pending_confirm" },
  { label: "已签收", value: "signed" },
  { label: "已完成", value: "completed" },
  { label: "已拒绝", value: "rejected" },
  { label: "已取消", value: "canceled" },
] as const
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

/** 订单货物表固定 props，避免向导/详情每次渲染新建对象 */
export const CARGO_TABLE_PROPS = {
  maxHeight: 480,
  scroll: CARGO_TABLE_SCROLL,
  hover: true,
  tableLayout: "fixed" as const,
}
export const EMPTY_CARGO_TOTALS: CargoTotals = { quantity: 0, weight: 0 }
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
      return formartPositiveInteger(`${value}`) === `${value}` ? undefined : "数量不能为空"
    },
  },
  { field: "unit", required: "单位不能为空" },
]

/**
 * 按订单状态返回 Tag 主题色
 *
 * @param status 订单状态 code
 * @returns TDesign Tag 的 theme
 */
export function getOrderStatusTagTheme(status?: string) {
  if (!status) return "default" as const
  return ORDER_STATUS_TAG_THEME[status as OrderStatusCode] ?? ("default" as const)
}

/**
 * 接口货物项转为表格编辑行
 *
 * @param item 订单货物明细
 * @returns 可编辑表格行
 */
export function toCargoRow(item: OrderCargoItem): CargoRow {
  return {
    id: item?.cargoId ?? `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    cargoId: item?.cargoId,
    cargoName: item?.cargoName ?? "",
    cargoType: item?.cargoType ?? "",
    cargoTypeText: item?.cargoTypeText ?? "",
    quantity: item?.quantity ?? "",
    unit: item?.unit ?? "",
    unitText: item?.unitText ?? "",
    weight: item?.weight ?? "",
    receiveStatus: item?.receiveStatus,
    receiveStatusText: item?.receiveStatusText,
    deliveredTime: item?.deliveredTime,
    confirmedTime: item?.confirmedTime,
  }
}

/**
 * 汇总货物某一数值字段
 *
 * @param rows 货物行列表
 * @param field 数量或重量字段名
 * @returns 数值合计
 */
function sumCargoField(rows: CargoRow[], field: "quantity" | "weight") {
  return rows.reduce((acc, row) => {
    const raw = row[field]
    if (raw == null || raw === "") return acc
    const n = +raw
    if (!isFinite(n)) return acc
    return NP.plus(acc, n)
  }, 0)
}

/**
 * 计算货物数量与重量合计
 *
 * @param rows 货物行列表
 * @returns 总数量与总重量
 */
export function calcCargoTotals(rows: CargoRow[]): CargoTotals {
  return {
    quantity: sumCargoField(rows, "quantity"),
    weight: sumCargoField(rows, "weight"),
  }
}

/**
 * 格式化货物合计展示值
 *
 * @param value 合计数值
 * @param decimalPlaces 小数位数，不传则按整数展示
 * @returns 展示用字符串
 */
export function formatCargoTotal(value: number, decimalPlaces?: number) {
  if (!isFinite(value) || value === 0) return "0"
  if (decimalPlaces == null) return `${NP.round(value, 0)}`
  const text = trimTrailingZeros(NP.round(value, decimalPlaces).toFixed(decimalPlaces))
  return text || "0"
}

/**
 * 新建空货物行
 *
 * @returns 带临时 id 的空行
 */
export function createEmptyCargoRow(): CargoRow {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    cargoName: "",
    cargoType: "",
    quantity: "",
    unit: "",
    weight: "",
  }
}
