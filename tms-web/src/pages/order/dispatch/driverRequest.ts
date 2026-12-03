import api from "@/api"
import type { TablePageResult } from "@/interface"

export type DispatchDriverRow = {
  driverId: string | number
  driverName?: string
  phone?: string
}

type CacheEntry = {
  key: string
  data: TablePageResult<DispatchDriverRow>
  ts: number
}

const CACHE_TTL_MS = 30_000
/** 调度弹窗一次拉够常用司机，表格内用本地过滤，避免每行分页请求 */
const DISPATCH_DRIVER_PAGE_SIZE = 200

let cache: CacheEntry | null = null
let inflight: { key: string; promise: Promise<TablePageResult<DispatchDriverRow>> } | null = null

function cacheKey(params: Record<string, unknown>) {
  return JSON.stringify({
    pageNum: params.pageNum ?? 1,
    pageSize: params.pageSize ?? DISPATCH_DRIVER_PAGE_SIZE,
    status: "0",
  })
}

/** 启用司机分页：短时缓存 + 同参合并 */
export function requestActiveDrivers(params: Record<string, unknown> = {}) {
  const query = {
    pageNum: 1,
    pageSize: DISPATCH_DRIVER_PAGE_SIZE,
    ...params,
    status: "0",
  }
  const key = cacheKey(query)
  const now = Date.now()
  if (cache && cache.key === key && now - cache.ts < CACHE_TTL_MS) {
    return Promise.resolve(cache.data)
  }
  if (inflight?.key === key) return inflight.promise

  const promise = api
    .driverPageQuery<DispatchDriverRow>(query)
    .then((data) => {
      cache = { key, data, ts: Date.now() }
      return data
    })
    .finally(() => {
      if (inflight?.key === key) inflight = null
    })

  inflight = { key, promise }
  return promise
}

export function toDriverSelectOptions(rows?: DispatchDriverRow[]) {
  return (rows ?? []).map((item) => ({
    label: item.phone ? `${item.driverName}（${item.phone}）` : (item.driverName ?? "未知司机"),
    value: item.driverId,
  }))
}

export function clearDriverRequestCache() {
  cache = null
  inflight = null
}
