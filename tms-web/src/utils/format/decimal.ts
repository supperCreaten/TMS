import type { DecimalFormatOptions } from "@/interface"

export type { DecimalFormatOptions } from "@/interface"

/** 不允许输入 0 的字段，可按业务在此追加 */
const DISALLOW_ZERO_FIELDS = new Set<string>(["quantity", "taxInclusiveUnitPrice", "customerQuote", "estimatedMileage"])

/**
 * 禁止最终值为 0（含 0、0.0、0.00）。
 * 输入中允许 "0." / "0.0" 等中间态，以便继续输入 0.x。
 */
const disallowZeroValue = (value: string, place = 4) => {
  if (!value) return value
  if (value.endsWith(".")) return value
  if (place > 1 && new RegExp(`^0\\.0{1,${place - 1}}$`).test(value)) return value
  const num = Number(value)
  if (!Number.isNaN(num) && num === 0) return ""
  return value
}

function shouldDisallowZero(options?: DecimalFormatOptions) {
  return Boolean(options?.disallowZero || (options?.field && DISALLOW_ZERO_FIELDS.has(options.field)))
}

/**
 * 去掉小数末尾连续的 0，以及多余的小数点。
 * 如 25.00 → 25，32.0100 → 32.01，52. → 52
 *
 * @param value 待处理的数字字符串
 * @returns 去尾零后的字符串；无小数点时原样返回
 */
export const trimTrailingZeros = (value: string) => {
  if (!value || !value.includes(".")) return value
  return value.replace(/0+$/, "").replace(/\.$/, "")
}

/**
 * 失焦规范化：先去尾零，再按字段或选项禁止最终值为 0。
 *
 * @param value 输入框当前字符串
 * @param options 含 disallowZero、field 等格式化选项
 * @returns 规范化后的值；全空或仅 0 时可能返回空串
 */
export const normalizeDecimalOnBlur = (value: string, options?: DecimalFormatOptions) => {
  const trimmed = trimTrailingZeros(value.trim())
  if (!trimmed) return ""
  if (shouldDisallowZero(options)) {
    const num = Number(trimmed)
    if (!Number.isNaN(num) && num === 0) return ""
  }
  return trimmed
}

/**
 * 输入过程中限制为小数，最多 place 位（不去除末尾 0）。
 *
 * @param value 原始输入
 * @param place 小数最大位数，默认 4
 * @param options 可选禁止 0 的字段或标志
 * @returns 过滤非法字符并截断小数位后的字符串
 */
export const formartDecimalPlaces = (value: string, place = 4, options?: DecimalFormatOptions) => {
  const reg = new RegExp(`^(\\d+)\\.(\\d{${place}}).*$`)
  let result = value
    .replace(/[^0-9.]/g, "")
    .replace(/^\./, "0.")
    .replace(/\.{2,}/g, ".")
    .replace(".", "$#$")
    .replace(/\./g, "")
    .replace("$#$", ".")
    .replace(reg, "$1.$2")
    .replace(/^0+(\d)/, "$1")

  if (shouldDisallowZero(options)) {
    result = disallowZeroValue(result, place)
  }

  return result
}

/**
 * 限制输入为非负整数或 0（不允许小数）；带小数时只保留整数部分。
 *
 * @param value 原始输入
 * @returns 正整数或 0 的字符串；前导零会压缩
 */
export const formartInteger = (value: string) => {
  const intPart = value.replace(/[^\d.]/g, "").split(".")[0] ?? ""
  return intPart.replace(/^0+(\d)/, "$1")
}

/**
 * 限制输入为正整数（不含 0、不含小数）。
 *
 * @param value 原始输入
 * @returns 正整数字符串；结果为 0 时返回空串
 */
export const formartPositiveInteger = (value: string) => {
  const next = formartInteger(value)
  return next === "0" ? "" : next
}
