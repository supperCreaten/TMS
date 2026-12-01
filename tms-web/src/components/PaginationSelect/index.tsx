import { useEffect, useMemo } from "react"
import { Pagination, Select, SelectOption, SelectValue, type SelectProps } from "tdesign-react"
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
  getTextFieldValue?: (value: SelectValue<SelectOption>, options: PaginationOption<T, IdKey>[]) => void
}

export default function PaginationSelect<T extends object, IdKey extends keyof T>({
  request,
  labelKey,
  valueKey,
  idKey,
  popupProps,
  selectedLabel,
  getTextFieldValue,
  onChange,
  value,
  ...selectProps
}: PaginationSelectProps<T, IdKey>) {
  const { options, pageInfo, queryData, onCurrentChange } = usePaginationData<T, IdKey>({
    request,
    labelKey,
    valueKey,
    idKey,
  })

  useEffect(() => {
    void queryData()
  }, [])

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
