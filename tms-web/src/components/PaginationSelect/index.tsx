import { useEffect, useMemo, useRef, useState } from "react"
import { Pagination, Select, type SelectOption, type SelectProps, type SelectValue } from "tdesign-react"
import clsx from "clsx"
import type { TablePageResult } from "@/interface"
import usePaginationData, {
  type PaginationLabelKey,
  type PaginationOption,
  type PaginationValueKey,
} from "./usePaginationData"
import "./index.css"

type PaginationSelectProps<T extends object, IdKey extends keyof T> = Omit<SelectProps, "options"> & {
  request: (params: Record<string, unknown>) => Promise<TablePageResult<T>>
  /** 字段名，或函数 */
  labelKey: PaginationLabelKey<T>
  /** 字段名，或函数 */
  valueKey: PaginationValueKey<T>
  idKey: IdKey
  /** 首次展开再请求，默认 true */
  lazy?: boolean
  /** 请求维度变化时重置（如部门切换） */
  requestKey?: string
  /** 当前值还没出现在选项里时，用它显示名称 */
  fallbackLabel?: string
  getTextFieldValue?: (value: SelectValue<SelectOption>, options: PaginationOption<T, IdKey>[]) => void
}

type OptValue = string | number

function toValues(value: SelectValue<SelectOption> | undefined): OptValue[] {
  if (value == null || value === "") return []
  return (Array.isArray(value) ? value : [value]).filter(
    (v): v is OptValue => typeof v === "string" || typeof v === "number",
  )
}

/** 按 values 从 cache + page 取 option（page 覆盖 cache） */
function pickOpts<O extends { value: OptValue }>(values: OptValue[], cache: O[], page: O[]) {
  const map = new Map(cache.map((o) => [o.value, o]))
  for (const o of page) map.set(o.value, o)
  return values.map((v) => map.get(v)).filter(Boolean) as O[]
}

/** 已选但不在当前页的 option 前置合并，避免跨页丢标签 */
function withSelected<O extends { value: OptValue }>(page: O[], selected: O[]) {
  if (!selected.length) return page
  const inPage = new Set(page.map((o) => o.value))
  const head = selected.filter((o) => !inPage.has(o.value))
  return head.length ? [...head, ...page] : page
}

export default function PaginationSelect<T extends object, IdKey extends keyof T>({
  request,
  labelKey,
  valueKey,
  idKey,
  popupProps,
  lazy = true,
  requestKey,
  fallbackLabel,
  getTextFieldValue,
  onChange,
  onPopupVisibleChange,
  value,
  ...selectProps
}: PaginationSelectProps<T, IdKey>) {
  const loadedRef = useRef(false)
  const { options, pageInfo, queryData, onCurrentChange, reset } = usePaginationData<T, IdKey>({
    request,
    labelKey,
    valueKey,
    idKey,
  })
  const [selected, setSelected] = useState<PaginationOption<T, IdKey>[]>([])

  useEffect(() => {
    loadedRef.current = false
    reset()
    if (lazy) return
    loadedRef.current = true
    void queryData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lazy, requestKey, reset])

  // 翻页 / 受控 value 同步已选缓存（非受控时保留已选 keys）
  useEffect(() => {
    setSelected((prev) => pickOpts(value === undefined ? prev.map((o) => o.value) : toValues(value), prev, options))
  }, [options, value])

  const merged = useMemo(() => {
    const page = withSelected(options, selected)
    const current = toValues(value)
    if (!fallbackLabel || current.length !== 1) return page
    const selectedValue = current[0]
    if (page.some((item) => item.value === selectedValue || String(item.value) === String(selectedValue))) return page
    return [
      {
        label: fallbackLabel,
        value: selectedValue,
        id: selectedValue as T[IdKey],
        row: undefined as unknown as T,
      },
      ...page,
    ]
  }, [options, selected, fallbackLabel, value])

  return (
    <Select
      clearable
      filterable
      {...selectProps}
      value={value}
      options={merged}
      popupProps={{
        ...popupProps,
        overlayInnerClassName: clsx("pagination-select__popup", popupProps?.overlayInnerClassName),
      }}
      onPopupVisibleChange={(open, context) => {
        if (open && lazy && !loadedRef.current) {
          loadedRef.current = true
          void queryData()
        }
        onPopupVisibleChange?.(open, context)
      }}
      onChange={(nextValue, context) => {
        const nextSelected = pickOpts(toValues(nextValue), selected, options)
        setSelected(nextSelected)
        onChange?.(nextValue, context)
        getTextFieldValue?.(nextValue, withSelected(options, nextSelected))
      }}
      panelBottomContent={
        <Pagination
          size="small"
          total={pageInfo.total}
          pageSize={pageInfo.pageSize}
          current={pageInfo.pageNum}
          showPageSize={false}
          showPreviousAndNextBtn
          showJumper={false}
          showFirstAndLastPageBtn={false}
          totalContent
          onCurrentChange={onCurrentChange}
        />
      }
    />
  )
}
