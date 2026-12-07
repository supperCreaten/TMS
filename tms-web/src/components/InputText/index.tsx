import { formartDecimalPlaces, normalizeDecimalOnBlur } from "@/utils/format/decimal"
import { Input, Textarea } from "tdesign-react"

import type { InputFilterFn, InputTextProps } from "@/interface"

export type { InputFilterFn, InputTextProps } from "@/interface"

type FormatOptions = {
  /** 输入时去空格，默认 true */
  filterSpace?: boolean
  /**
   * 小数位数。未传 `inputRule` 时默认走 formartDecimalPlaces；
   * 传了 `inputRule` 则不再套用小数位过滤。
   */
  decimalPlaces?: number
  /** 配合 formartDecimalPlaces：仅正数 */
  positive?: boolean
  /**
   * 自定义输入过滤。传入后优先使用；
   * 不传且设置了 decimalPlaces 时，默认使用 formartDecimalPlaces。
   */
  inputRule?: InputFilterFn
}

/**
 * 按模式去除空白：单行去掉全部空白，多行保留换行并去掉空格与制表符。
 *
 * @param raw 原始输入
 * @param keepNewlines 为 true 时保留换行符
 * @returns 处理后的字符串
 */
function stripSpace(raw: string, keepNewlines: boolean) {
  return keepNewlines ? raw.replace(/[^\S\n]+/g, "") : raw.replace(/\s+/g, "")
}

/**
 * 单行输入过滤：先去空格，再按 inputRule 或 decimalPlaces 规则格式化。
 *
 * @param raw 原始输入
 * @param options 空格、小数位与自定义规则配置
 * @returns 格式化后的值
 */
function formatInputValue(raw: string, options: FormatOptions) {
  const { filterSpace = true, decimalPlaces, positive, inputRule } = options
  let next = filterSpace ? stripSpace(raw, false) : raw

  if (inputRule) {
    next = inputRule(next)
  } else if (decimalPlaces != null) {
    next = formartDecimalPlaces(next, decimalPlaces, { disallowZero: positive })
  }

  return next
}

/**
 * Input / Textarea 二次封装：默认去空格，支持自定义 inputRule 或按小数位过滤。
 *
 * @param props 含 textarea 分支及过滤相关扩展属性
 * @returns TDesign Input 或 Textarea
 */
export default function InputText(props: InputTextProps) {
  if (props.textarea) {
    const { textarea: _textarea, filterSpace = true, inputRule, onChange, onBlur, ...rest } = props
    /** 多行模式下的输入过滤（可保留换行） */
    const filter = (raw: string) => {
      let next = filterSpace ? stripSpace(raw, true) : raw
      if (inputRule) next = inputRule(next)
      return next
    }

    // 接口常回填 null，textarea 受控 value 不能为 null
    const value = rest.value == null ? "" : rest.value

    return (
      <Textarea
        {...rest}
        value={value}
        onChange={(val, ctx) => {
          onChange?.(filter(val ?? ""), ctx)
        }}
        onBlur={(val, ctx) => {
          const current = val ?? ""
          const next = filter(current)
          if (next !== current) onChange?.(next, undefined)
          onBlur?.(next, ctx)
        }}
      />
    )
  }

  const {
    textarea: _textarea,
    filterSpace = true,
    decimalPlaces,
    positive,
    inputRule,
    onChange,
    onBlur,
    ...rest
  } = props
  const formatOptions = { filterSpace, decimalPlaces, positive, inputRule }
  const value = rest.value == null ? "" : rest.value

  return (
    <Input
      {...rest}
      value={value}
      onChange={(val, ctx) => {
        onChange?.(formatInputValue(val ?? "", formatOptions), ctx)
      }}
      onBlur={(val, ctx) => {
        const current = val ?? ""
        let next = formatInputValue(current, formatOptions)
        // 未自定义 inputRule、且启用了小数位时，失焦再规范化尾零
        if (!inputRule && decimalPlaces != null) {
          next = normalizeDecimalOnBlur(next, { disallowZero: positive })
        }
        if (next !== current) onChange?.(next, undefined)
        onBlur?.(next, ctx)
      }}
    />
  )
}
