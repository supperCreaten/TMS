import { VEHICLE_LENGTH_OPTIONS, VEHICLE_TYPE_OPTIONS } from "@/pages/resource/constants"

/** 调度方式 */
export const SCHEDULING_METHOD = {
  assign: "0",
  grab: "1",
} as const

export type SchedulingMethod = (typeof SCHEDULING_METHOD)[keyof typeof SCHEDULING_METHOD]

/** 社会抢单结算方式 */
export const DISPATCH_SETTLE_OPTIONS = [
  { label: "到付", value: "arrival" },
  { label: "回单结", value: "receipt" },
  { label: "其他", value: "other" },
] as const

/** 调度选车：车辆类型（含不限） */
export const DISPATCH_VEHICLE_TYPE_OPTIONS = [
  { label: "不限", value: "不限" },
  ...VEHICLE_TYPE_OPTIONS,
]

/** 调度选车：车长（含不限） */
export const DISPATCH_VEHICLE_LENGTH_OPTIONS = [
  { label: "不限", value: "不限" },
  ...VEHICLE_LENGTH_OPTIONS,
]

/** 调度货物行（表格编辑） */
export type DispatchCargoRow = {
  id: string
  cargoId?: string
  cargoName?: string
  quantity?: string
  weight?: string
  unit?: string
  unitText?: string
  vehicleType?: string
  vehicleLength?: string
  driverId?: string | number
  driverName?: string
  driverPhone?: string
  vehicleId?: string | number
  plateNo?: string
  vehicleName?: string
}

/**
 * 省市区数组拼接为展示文案
 *
 * @param list 省市区文案数组
 * @returns 展示文案
 */
export function formatRegionText(list?: unknown) {
  if (!Array.isArray(list) || list.length === 0) return "-"
  const texts = list.flatMap((item) => {
    if (item == null) return []
    if (typeof item === "string" || typeof item === "number" || typeof item === "bigint" || typeof item === "boolean") {
      const text = `${item}`
      return text ? [text] : []
    }
    return []
  })
  return texts.length ? texts.join(" · ") : "-"
}

/**
 * 手机号中间四位脱敏
 *
 * @param phone 手机号
 * @returns 脱敏后的号码
 */
export function maskPhone(phone?: string) {
  if (!phone) return ""
  const raw = String(phone)
  if (raw.length < 7) return raw
  return `${raw.slice(0, 3)}****${raw.slice(-4)}`
}
