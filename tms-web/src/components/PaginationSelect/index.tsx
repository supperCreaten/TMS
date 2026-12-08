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

/**
 * 将 Select 受控值规范为字符串或数字数组。
 *
 * @param value Select 当前值
 * @returns 非空的选项值列表
 */
function toValues(value: SelectValue<SelectOption> | undefined): OptValue[] {
  if (value == null || value === "" || value === true || value === false) return []
  const list = Array.isArray(value) ? value : [value]
  return list.flatMap((item) => {
    if (item == null || item === "" || item === true || item === false) return []
    if (Array.isArray(item) || (item as SelectOption).label != null) return []
    return [item]
  })
}

/**
 * 按已选值从缓存与当前页选项中解析完整 option（当前页同值覆盖缓存）。
 *
 * @param values 已选值列表
 * @param cache 历史已选选项
 * @param page 当前页选项
 * @returns 与 values 顺序对应的 option 列表
 */
function pickOpts<O extends { value: OptValue }>(values: OptValue[], cache: O[], page: O[]) {
  const map = new Map(cache.map((o) => [o.value, o]))
  for (const o of page) map.set(o.value, o)
  return values.map((v) => map.get(v)).filter(Boolean) as O[]
}

/**
 * 将已选但不在当前页的 option 前置合并，避免翻页后丢失展示标签。
 *
 * @param page 当前页选项
 * @param selected 已选中的选项缓存
 * @returns 合并后的下拉选项列表
 */
function withSelected<O extends { value: OptValue }>(page: O[], selected: O[]) {
  if (!selected.length) return page
  const inPage = new Set(page.map((o) => o.value))
  const head = selected.filter((o) => !inPage.has(o.value))
  return head.length ? [...head, ...page] : page
}

/**
 * 带底部分页器的远程 Select：支持懒加载、跨页保留已选标签及 fallback 展示。
 *
 * @param props 分页请求、字段映射与 TDesign Select 透传属性
 * @returns 集成分页控件的 Select
 */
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

  /** 合并当前页、已选缓存，并在必要时注入 fallback 占位项 */
  const merged = useMemo(() => {
    const page = withSelected(options, selected)
    const current = toValues(value)
    if (!fallbackLabel || current.length !== 1) return page
    const selectedValue = current[0]
    if (page.some((item) => item.value === selectedValue || `${item.value}` === `${selectedValue}`)) return page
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
