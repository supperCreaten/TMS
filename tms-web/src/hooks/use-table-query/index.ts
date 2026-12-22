import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type {
  AddRowPosition,
  RefreshOptions,
  UseTableQueryOptions,
  UseTableQueryReturn,
} from "@/interface"
import type { PageInfo, PaginationProps, TableRowData } from "tdesign-react"

export type {
  AddRowPosition,
  RefreshOptions,
  TablePageResult,
  UseTableQueryOptions,
  UseTableQueryReturn,
} from "@/interface"

/**
 * 解析查询条件：函数型即时取值，对象型直接使用。
 *
 * @param params 对象或返回查询条件的函数
 * @returns 请求用的筛选参数
 */
function resolveSearchParams(
  params: UseTableQueryOptions<TableRowData>["searchParams"],
): Record<string, unknown> {
  return typeof params === "function" ? (params() ?? {}) : (params ?? {})
}

/**
 * 组装远程列表请求参数。
 * 先合并筛选条件，再写入分页，避免 searchParams 覆盖 pageNum/pageSize。
 *
 * @param searchParams 当前查询条件
 * @param enablePagination 是否附带分页参数
 * @param page 页码
 * @param size 每页条数
 * @returns 发给 request 的完整参数
 */
function buildFetchParams(
  searchParams: UseTableQueryOptions<TableRowData>["searchParams"],
  enablePagination: boolean,
  page: number,
  size: number,
): Record<string, unknown> {
  return Object.assign(
    {},
    resolveSearchParams(searchParams),
    enablePagination ? { pageNum: page, pageSize: size } : {},
  )
}

/**
 * 读取行主键。
 *
 * @param row 表格行
 * @param keyField 主键字段名
 * @returns 主键值
 */
function readRowKey(row: TableRowData, keyField: string) {
  return (row as Record<string, unknown>)[keyField]
}

/**
 * 表格数据与分页。
 * - 远程：传 `request`；对象型 `searchParams` 变化会重置页码并重查；函数型在每次请求时取值。
 * - 本地：用 `setTableData` / `addRow` / `addRows` / `updateRow(ByKey)` / `removeRow(ByKey)`。
 */
export default function useTableQuery<T extends TableRowData>(
  options: UseTableQueryOptions<T> = {},
): UseTableQueryReturn<T> {
  const {
    request,
    defaultCurrent = 1,
    defaultPageSize = 10,
    autoRequest = true,
    enablePagination = true,
    searchParams,
  } = options

  const isRemote = typeof request === "function"
  const isSearchParamsGetter = typeof searchParams === "function"

  const [current, setCurrent] = useState(defaultCurrent)
  const [pageSize, setPageSize] = useState(defaultPageSize)
  const [loading, setLoading] = useState(false)
  const [total, setTotal] = useState(0)
  const [dataSource, setDataSource] = useState<T[]>([])

  /** 当前分页；请求与 refresh 读这里，避免闭包拿到旧页码 */
  const pageRef = useRef({ current, pageSize })
  const searchParamsRef = useRef(searchParams)
  const requestRef = useRef(request)
  const dataSourceRef = useRef(dataSource)
  /** 递增作废旧请求（含卸载），只采纳最新结果 */
  const fetchIdRef = useRef(0)
  /** 跳过 searchParams 首次 effect，避免与 autoRequest 重复请求 */
  const isFirstSearchParamsEffectRef = useRef(true)

  pageRef.current = { current, pageSize }
  searchParamsRef.current = searchParams
  requestRef.current = request
  dataSourceRef.current = dataSource

  // 卸载时作废进行中的请求
  useEffect(
    () => () => {
      fetchIdRef.current += 1
    },
    [],
  )

  /**
   * 发起远程分页请求。
   * 通过 fetchId 丢弃过期响应，避免快速翻页时旧数据覆盖新数据。
   * request / searchParams / 页码走 ref；enablePagination 很少变化，直接作为依赖。
   */
  const fetchData = useCallback(
    async (nextCurrent?: number, nextPageSize?: number) => {
      const fetchRequest = requestRef.current
      if (typeof fetchRequest !== "function") return

      const fetchId = ++fetchIdRef.current
      /** 当前请求是否仍是最新一次 */
      const isLatest = () => fetchId === fetchIdRef.current

      setLoading(true)
      try {
        const page = nextCurrent ?? pageRef.current.current
        const size = nextPageSize ?? pageRef.current.pageSize
        const data = await fetchRequest(buildFetchParams(searchParamsRef.current, enablePagination, page, size))
        if (!isLatest()) return
        setDataSource(data?.rows ?? [])
        setTotal(data?.total ?? 0)
      } finally {
        if (isLatest()) setLoading(false)
      }
    },
    [enablePagination],
  )

  /** 页码重置为第 1 页（同步更新 state 与 ref） */
  const goFirstPage = useCallback(() => {
    setCurrent(1)
    pageRef.current = { ...pageRef.current, current: 1 }
  }, [])

  /**
   * 刷新远程列表。
   * @param opts.resetCurrent 为 true 时先回到第 1 页再请求（常用于筛选后）
   */
  const refresh = useCallback(
    async (opts?: RefreshOptions) => {
      if (typeof requestRef.current !== "function") return
      if (opts?.resetCurrent) {
        goFirstPage()
        await fetchData(1, pageRef.current.pageSize)
        return
      }
      await fetchData()
    },
    [fetchData, goFirstPage],
  )

  /** TDesign 分页 onChange：更新页码并拉取对应页数据 */
  const onPageChange = useCallback(
    (pageInfo: PageInfo) => {
      setCurrent(pageInfo.current)
      setPageSize(pageInfo.pageSize)
      pageRef.current = { current: pageInfo.current, pageSize: pageInfo.pageSize }
      void fetchData(pageInfo.current, pageInfo.pageSize)
    },
    [fetchData],
  )

  /** 本地更新 dataSource，并同步 total（勿在 setState updater 内再调 setState） */
  const patchLocalData = useCallback(
    (updater: (prev: T[]) => T[]) => {
      if (isRemote) return
      const next = updater(dataSourceRef.current)
      if (next === dataSourceRef.current) return
      dataSourceRef.current = next
      setDataSource(next)
      setTotal(next.length)
    },
    [isRemote],
  )

  /** 覆盖本地全量数据（仅本地模式） */
  const setTableData = useCallback(
    (data: T[] | ((prev: T[]) => T[])) => {
      patchLocalData((prev) => (typeof data === "function" ? data(prev) : data))
    },
    [patchLocalData],
  )

  /** 批量追加行（仅本地模式） */
  const addRows = useCallback(
    (newRows: T[], position: AddRowPosition = "start") => {
      if (!newRows.length) return
      patchLocalData((prev) => (position === "start" ? [...newRows, ...prev] : [...prev, ...newRows]))
    },
    [patchLocalData],
  )

  /** 追加一行（仅本地模式） */
  const addRow = useCallback((row: T, position?: AddRowPosition) => addRows([row], position), [addRows])

  /** 按索引局部更新一行（仅本地模式） */
  const updateRow = useCallback(
    (index: number, patch: Partial<T>) => {
      if (index < 0) return
      patchLocalData((prev) => {
        if (index >= prev.length) return prev
        return prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
      })
    },
    [patchLocalData],
  )

  /** 按行主键局部更新（仅本地模式） */
  const updateRowByKey = useCallback(
    (key: string | number, patch: Partial<T>, keyField = "id") => {
      patchLocalData((prev) => {
        let changed = false
        const next = prev.map((item) => {
          if (readRowKey(item, keyField) !== key) return item
          changed = true
          return { ...item, ...patch }
        })
        return changed ? next : prev
      })
    },
    [patchLocalData],
  )

  /** 按索引删除一行（仅本地模式） */
  const removeRow = useCallback(
    (index: number) => {
      if (index < 0) return
      patchLocalData((prev) => {
        if (index >= prev.length) return prev
        return prev.filter((_, i) => i !== index)
      })
    },
    [patchLocalData],
  )

  /** 按行主键删除（仅本地模式） */
  const removeRowByKey = useCallback(
    (key: string | number, keyField = "id") => {
      patchLocalData((prev) => {
        const next = prev.filter((item) => readRowKey(item, keyField) !== key)
        return next.length === prev.length ? prev : next
      })
    },
    [patchLocalData],
  )

  /** 命令式读取当前 dataSource（走 ref，避免闭包过期） */
  const getDataSource = useCallback(() => dataSourceRef.current.slice(), [])

  const searchParamsKey = useMemo(
    () => (isSearchParamsGetter ? "" : JSON.stringify(searchParams ?? {})),
    [isSearchParamsGetter, searchParams],
  )
  // 远程：函数型只做首次请求；对象型继续监听变化并重查
  useEffect(() => {
    if (!isRemote) return

    if (isSearchParamsGetter) {
      if (autoRequest) fetchData(defaultCurrent, defaultPageSize)
      return
    }

    if (isFirstSearchParamsEffectRef.current) {
      isFirstSearchParamsEffectRef.current = false
      if (autoRequest) fetchData(defaultCurrent, defaultPageSize)
      return
    }

    goFirstPage()
    fetchData(1, pageRef.current.pageSize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParamsKey])

  /** 组装 TDesign Table 所需的 pagination（本地模式 / 关闭分页时不展示） */
  const pagination = useMemo<PaginationProps | undefined>(
    () =>
      isRemote && enablePagination ? { current, pageSize, total, showJumper: true, onChange: onPageChange } : undefined,
    [isRemote, enablePagination, current, pageSize, total, onPageChange],
  )

  return {
    dataSource,
    loading,
    total,
    current,
    pageSize,
    pagination,
    refresh,
    setTableData,
    addRow,
    addRows,
    updateRow,
    updateRowByKey,
    removeRow,
    removeRowByKey,
    getDataSource,
  }
}
