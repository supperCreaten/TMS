import { useCallback, useRef, useState } from "react"
import type { TNode } from "tdesign-react/es/common"
import type { TablePageResult } from "@/interface"

export type PaginationLabelKey<T extends object> = keyof T | ((row: T) => TNode)
export type PaginationValueKey<T extends object> = keyof T | ((row: T) => string | number)

export type PaginationOption<T extends object, IdKey extends keyof T> = {
  label: TNode
  value: string | number
  id: T[IdKey]
  row: T
}

export default function usePaginationData<T extends object, IdKey extends keyof T>(props: {
  request: (params: Record<string, unknown>) => Promise<TablePageResult<T>>
  labelKey: PaginationLabelKey<T>
  valueKey: PaginationValueKey<T>
  idKey: IdKey
}) {
  const propsRef = useRef(props)
  propsRef.current = props

  const [options, setOptions] = useState<PaginationOption<T, IdKey>[]>([])
  const [pageInfo, setPageInfo] = useState({ total: 0, pageNum: 1, pageSize: 10 })

  const reset = useCallback(() => {
    setOptions([])
    setPageInfo({ total: 0, pageNum: 1, pageSize: 10 })
  }, [])

  const queryData = useCallback(async (params: Record<string, unknown> = {}) => {
    const { request, labelKey, valueKey, idKey } = propsRef.current
    const pageNum = (params.pageNum as number) ?? 1
    const pageSize = (params.pageSize as number) ?? 10
    const data = await request({ pageNum, pageSize, ...params })
    setOptions(
      (data?.rows ?? []).map((row) => ({
        label: typeof labelKey === "function" ? labelKey(row) : String(row[labelKey] ?? ""),
        value: typeof valueKey === "function" ? valueKey(row) : (row[valueKey] as string | number),
        id: row[idKey],
        row,
      })),
    )
    setPageInfo({ total: data?.total ?? 0, pageNum, pageSize })
  }, [])

  const onCurrentChange = useCallback(
    (pageNum: number) => {
      setPageInfo((prev) => ({ ...prev, pageNum }))
      void queryData({ pageNum })
    },
    [queryData],
  )

  return { options, pageInfo, queryData, onCurrentChange, reset }
}
