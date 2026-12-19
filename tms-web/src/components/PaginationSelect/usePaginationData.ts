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

/**
 * 分页下拉数据钩子：请求分页列表并映射为 Select 的 options 与分页信息。
 *
 * @param props.request 分页查询接口
 * @param props.labelKey 选项展示文案字段或映射函数
 * @param props.valueKey 选项值字段或映射函数
 * @param props.idKey 行主键字段，用于缓存已选项
 * @returns options、pageInfo、queryData、onCurrentChange、reset
 */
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

  /** 清空选项并将分页重置为第一页默认条数 */
  const reset = useCallback(() => {
    setOptions([])
    setPageInfo({ total: 0, pageNum: 1, pageSize: 10 })
  }, [])

  /**
   * 拉取指定页数据并写入 options 与 pageInfo。
   *
   * @param params 可选 pageNum、pageSize 及其它查询参数
   */
  const queryData = useCallback(async (params: Record<string, unknown> = {}) => {
    const { request, labelKey, valueKey, idKey } = propsRef.current
    const pageNum = (params.pageNum as number) ?? 1
    const pageSize = (params.pageSize as number) ?? 10
    const data = await request({ pageNum, pageSize, ...params })
    setOptions(
      (data?.rows ?? []).map((row) => ({
        label: typeof labelKey === "function" ? labelKey(row) : `${row?.[labelKey] ?? ""}`,
        value: typeof valueKey === "function" ? valueKey(row) : (row?.[valueKey] as string | number),
        id: row?.[idKey],
        row,
      })),
    )
    setPageInfo({ total: data?.total ?? 0, pageNum, pageSize })
  }, [])

  /**
   * 下拉底部 Pagination 翻页时更新当前页并重新请求。
   *
   * @param pageNum 目标页码
   */
  const onCurrentChange = useCallback(
    (pageNum: number) => {
      setPageInfo((prev) => ({ ...prev, pageNum }))
      void queryData({ pageNum })
    },
    [queryData],
  )

  return { options, pageInfo, queryData, onCurrentChange, reset }
}
