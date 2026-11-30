import { useState } from "react"
import type { SelectOption } from "tdesign-react"
import type { TablePageResult } from "@/interface"

export type PaginationOption<T extends object, IdKey extends keyof T> = SelectOption & {
  id: T[IdKey]
}

export default function usePaginationData<T extends object, IdKey extends keyof T>(props: {
  request: (params: Record<string, unknown>) => Promise<TablePageResult<T>>
  labelKey: keyof T
  valueKey: keyof T
  idKey: IdKey
}) {
  const { request, labelKey, valueKey, idKey } = props
  const [options, setOptions] = useState<PaginationOption<T, IdKey>[]>([])
  const [pageInfo, setPageInfo] = useState({ total: 0, pageNum: 1, pageSize: 10 })
  const queryData = async (params: Record<string, unknown> = {}) => {
    const data = await request({ pageNum: pageInfo.pageNum, pageSize: pageInfo.pageSize, ...params })
    const rows = data?.rows ?? []
    setOptions(
      rows.map((row) => ({
        label: String(row[labelKey] ?? ""),
        value: row[valueKey] as string | number,
        id: row[idKey],
      })),
    )
    setPageInfo((prev) => ({ ...prev, total: data?.total ?? 0 }))
  }

  const onCurrentChange = (current: number) => {
    setPageInfo((prev) => ({ ...prev, pageNum: current }))
    queryData({ pageNum: current })
  }

  return { options, pageInfo, queryData, onCurrentChange }
}
