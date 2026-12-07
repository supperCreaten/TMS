import { createElement } from "react"
import type {
  TableFieldRule,
  TableRowFieldError,
  ValidateTableRowsOptions,
  ValidateTableRowsResult,
} from "@/interface"
import type { TableRowData } from "tdesign-react"
import { MessagePlugin, NotificationPlugin } from "tdesign-react"

export type {
  TableFieldRule,
  TableRowFieldError,
  ValidateTableRowsOptions,
  ValidateTableRowsResult,
} from "@/interface"

function isEmptyValue(value: unknown) {
  if (value == null) return true
  if (typeof value === "string") return value.trim() === ""
  if (Array.isArray(value)) return value.length === 0
  return false
}

function resolveRequiredMessage(rule: TableFieldRule<TableRowData>) {
  if (typeof rule.required === "string") return rule.required
  return `${rule.field}不能为空`
}

/**
 * 将字段错误按行索引合并为「第 N 行：a；b」文案列表。
 *
 * @param errors 行级字段错误列表
 * @returns 按行号升序的提示字符串数组
 */
export function formatTableRowMessages(errors: TableRowFieldError[]) {
  const byRow = new Map<number, string[]>()
  for (const err of errors) {
    const list = byRow.get(err.rowIndex) ?? []
    list.push(err.message)
    byRow.set(err.rowIndex, list)
  }
  return [...byRow.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rowIndex, messages]) => `第${rowIndex + 1}行：${messages.join("；")}`)
}

/**
 * 弹出「校验未通过」通知（按行汇总，不改表格行样式）。
 *
 * @param rowMessages 按行格式化的错误文案
 * @param options 可选标题与展示时长（毫秒）
 */
export function notifyTableValidateFail(rowMessages: string[], options?: { title?: string; duration?: number }) {
  if (!rowMessages.length) return
  const title = options?.title ?? "校验未通过"
  const duration = options?.duration ?? 4500
  NotificationPlugin.error({
    title,
    content: createElement(
      "div",
      {
        className: "table-validate-fail-content",
        style: { color: "var(--td-error-color)", lineHeight: "22px" },
      },
      rowMessages.map((msg) => createElement("div", { key: msg }, msg)),
    ),
    duration,
    placement: "top-right",
  })
}

/**
 * 对表格行数据按规则校验（不依赖单元格 DOM，适合虚拟滚动）。
 *
 * @param options 行数据、规则、最少行数及是否自动通知等
 * @returns 是否通过、错误明细、按行文案及首条消息
 */
export function validateTableRows<T extends TableRowData>(
  options: ValidateTableRowsOptions<T>,
): ValidateTableRowsResult {
  const {
    rows,
    rules,
    rowKey = "id",
    minRows,
    minRowsMessage = "请至少添加一条数据",
    notify = true,
    notifyTitle = "校验未通过",
    notifyDuration = 4500,
  } = options

  const errors: TableRowFieldError[] = []

  if (minRows != null && rows.length < minRows) {
    const message = minRowsMessage
    errors.push({ rowKey: "", rowIndex: -1, field: "", message })
    const rowMessages = [message]
    if (notify) notifyTableValidateFail(rowMessages, { title: notifyTitle, duration: notifyDuration })
    return { valid: false, errors, rowMessages, firstMessage: message }
  }

  rows.forEach((row, rowIndex) => {
    const key = (row as Record<string, unknown>)[rowKey]
    const rowKeyValue = (key as string | number | undefined) ?? rowIndex

    for (const rule of rules) {
      const value = (row as Record<string, unknown>)[rule.field]

      if (rule.required) {
        if (isEmptyValue(value)) {
          errors.push({
            rowKey: rowKeyValue,
            rowIndex,
            field: rule.field,
            message: resolveRequiredMessage(rule as TableFieldRule<TableRowData>),
          })
          continue
        }
      }

      if (rule.validator) {
        const msg = rule.validator(value, row, rowIndex)
        if (msg) {
          errors.push({
            rowKey: rowKeyValue,
            rowIndex,
            field: rule.field,
            message: msg,
          })
        }
      }
    }
  })
  const rowMessages = formatTableRowMessages(errors)
  const valid = errors.length === 0
  if (!valid && notify) {
    notifyTableValidateFail(rowMessages, { title: notifyTitle, duration: notifyDuration })
  }

  return {
    valid,
    errors,
    rowMessages,
    firstMessage: rowMessages[0],
  }
}

/**
 * 从 getDataSource 取行并校验；无数据时仅 warning 提示。
 *
 * @param getDataSource 表格取数函数
 * @param options 除 rows 外的校验选项
 * @returns 校验结果；无行数据时返回 undefined
 */
export function validateTableDataSource<T extends TableRowData>(
  getDataSource: (() => T[]) | undefined | null,
  options: Omit<ValidateTableRowsOptions<T>, "rows">,
): ValidateTableRowsResult | undefined {
  const rows = getDataSource?.() ?? []
  if (!rows?.length) {
    MessagePlugin.warning("请至少添加一条数据", 30 * 1000)
    return
  }
  return validateTableRows({ ...options, rows })
}
