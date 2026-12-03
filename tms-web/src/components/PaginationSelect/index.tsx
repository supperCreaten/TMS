import { useEffect, useMemo, useRef } from "react"
import { Pagination, Select, type SelectOption, type SelectProps, type SelectValue } from "tdesign-react"
import clsx from "clsx"
import type { TablePageResult } from "@/interface"
import usePaginationData, { type PaginationOption } from "./usePaginationData"
import "./index.css"

type PaginationSelectProps<T extends object, IdKey extends keyof T> = Omit<SelectProps, "options"> & {
  request: (params: Record<string, unknown>) => Promise<TablePageResult<T>>
  labelKey: keyof T
  valueKey: keyof T
  idKey: IdKey
  /** 当前值不在本页 options 时的回显文案（编辑回填） */
  selectedLabel?: string
  /**
   * 首次展开弹层再请求。默认 true，避免筛选项/表单挂载即打接口。
   * 仅在必须首屏回填 options 时传 false。
   */
  lazy?: boolean
  /** 请求维度变化时重置缓存（如部门切换后岗位列表） */
  requestKey?: string
  getTextFieldValue?: (value: SelectValue<SelectOption>, options: PaginationOption<T, IdKey>[]) => void
}

export default function PaginationSelect<T extends object, IdKey extends keyof T>({
  request,
  labelKey,
  valueKey,
  idKey,
  popupProps,
  selectedLabel,
  lazy = true,
  requestKey,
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

  // 仅 requestKey / lazy 变化时重置；request 用 ref，避免父组件内联函数导致反复清空
  useEffect(() => {
    loadedRef.current = false
    reset()
    if (lazy) return
    loadedRef.current = true
    void queryData()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- queryData 稳定且读最新 requestRef
  }, [lazy, requestKey, reset])

  const mergedOptions = useMemo(() => {
    if (value == null || value === "") return options
    if (options.some((item) => item.value === value)) return options
    if (!selectedLabel) return options
    return [
      {
        label: selectedLabel,
        value: value as string | number,
        id: value as T[IdKey],
      },
      ...options,
    ]
  }, [options, value, selectedLabel])

  return (
    <Select
      clearable
      filterable
      {...selectProps}
      value={value}
      options={mergedOptions}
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
        onChange?.(nextValue, context)
        getTextFieldValue?.(nextValue, mergedOptions)
      }}
      panelBottomContent={
        <Pagination
          size="small"
          total={pageInfo.total}
          pageSize={pageInfo.pageSize}
          current={pageInfo.pageNum}
          onCurrentChange={onCurrentChange}
        />
      }
    />
  )
}
