import { useCallback, useRef, useState } from "react"
import type { TablePageResult } from "@/interface"

export type PaginationOption<T extends object, IdKey extends keyof T> = {
  label: string
  value: string | number
  id: T[IdKey]
}

export default function usePaginationData<T extends object, IdKey extends keyof T>(props: {
  request: (params: Record<string, unknown>) => Promise<TablePageResult<T>>
  labelKey: keyof T
  valueKey: keyof T
  idKey: IdKey
}) {
  const { request, labelKey, valueKey, idKey } = props
  const requestRef = useRef(request)
  requestRef.current = request

  const [options, setOptions] = useState<PaginationOption<T, IdKey>[]>([])
  const [pageInfo, setPageInfo] = useState({ total: 0, pageNum: 1, pageSize: 10 })

  const reset = useCallback(() => {
    setOptions([])
    setPageInfo({ total: 0, pageNum: 1, pageSize: 10 })
  }, [])

  const queryData = useCallback(
    async (params: Record<string, unknown> = {}) => {
      const pageNum = (params.pageNum as number) ?? 1
      const pageSize = (params.pageSize as number) ?? 10
      const data = await requestRef.current({ pageNum, pageSize, ...params })
      const rows = data?.rows ?? []
      setOptions(
        rows.map((row) => ({
          label: String(row[labelKey] ?? ""),
          value: row[valueKey] as string | number,
          id: row[idKey],
        })),
      )
      setPageInfo({ total: data?.total ?? 0, pageNum, pageSize })
    },
    [idKey, labelKey, valueKey],
  )

  const onCurrentChange = useCallback(
    (current: number) => {
      setPageInfo((prev) => ({ ...prev, pageNum: current }))
      void queryData({ pageNum: current })
    },
    [queryData],
  )

  return { options, pageInfo, queryData, onCurrentChange, reset }
}
