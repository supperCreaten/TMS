import { useEffect } from "react"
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
  getTextFieldValue: (value: SelectValue<SelectOption>, options: PaginationOption<T, IdKey>[]) => void
}

export default function PaginationSelect<T extends object, IdKey extends keyof T>({
  request,
  labelKey,
  valueKey,
  idKey,
  popupProps,
  getTextFieldValue,
  ...selectProps
}: PaginationSelectProps<T, IdKey>) {
  const { options, pageInfo, queryData, onCurrentChange } = usePaginationData<T, IdKey>({
    request,
    labelKey,
    valueKey,
    idKey,
  })

  useEffect(() => {
    queryData()
  }, [])

  return (
    <Select
      clearable
      filterable
      {...selectProps}
      options={options}
      popupProps={{
        ...popupProps,
        overlayInnerClassName: clsx("pagination-select__popup", popupProps?.overlayInnerClassName),
      }}
      onChange={(value) => {
        getTextFieldValue(value, options)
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
