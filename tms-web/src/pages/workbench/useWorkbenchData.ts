import { useCallback, useEffect, useRef, useState } from "react"
import { availableDrivers, occupiedDriverIds, orderPageQuery } from "@/api/order"
import { tabulationPageQuery } from "@/api/tabulation"
import { csgnContractPageQuery } from "@/api/contract"
import { customerPageQuery } from "@/api/customer"
import { carrierPageQuery } from "@/api/carrier"
import { vehiclePageQuery } from "@/api/vehicle"
import { REALTIME_UPDATE_INTERVAL_MS } from "@/constants/realtimeUpdate"
import type { OrderRow } from "@/interface/order"
import type { TabulationRow } from "@/interface/tabulation"
import { TabulationStatus } from "@/interface/tabulation"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import type { TablePageResult } from "@/interface"
import { getWorkbenchConfig } from "./config"
import {
  EMPTY_CAPACITY,
  buildContractInsight,
  buildTodos,
} from "./helpers"
import type {
  CapacityStats,
  ContractInsight,
  RankItem,
  TodoItem,
  WorkbenchData,
  WorkbenchLists,
  WorkbenchRecent,
  WorkbenchStats,
} from "./types"

const EMPTY_STATS: WorkbenchStats = {
  order: {},
  waybill: {},
  contract: {},
  resource: { customer: 0, carrier: 0, vehicle: 0, driver: 0 },
}

const EMPTY_RECENT: WorkbenchRecent = { orders: [], waybills: [], contracts: [] }
const EMPTY_LISTS: WorkbenchLists = { carriers: [], vehicleRank: [], driverRank: [], inTransit: [] }
const EMPTY_INSIGHT: ContractInsight = {
  pendingSign: 0,
  pendingBoth: 0,
  pendingA: 0,
  pendingB: 0,
  signed: 0,
  sampleAmount: 0,
  sampleCount: 0,
}

const STAT_PAGE = { pageNum: 1, pageSize: 1 } as const
const RECENT_PAGE = { pageNum: 1, pageSize: 10 } as const
const RANK_PAGE = { pageNum: 1, pageSize: 30 } as const
const CONTRACT_SAMPLE = { pageNum: 1, pageSize: 30 } as const
const IN_TRANSIT_PAGE = { pageNum: 1, pageSize: 6 } as const

function toCountMap(info?: Record<string, string>, fallbackTotal?: number) {
  const out: Record<string, number> = {}
  if (info) {
    for (const [key, raw] of Object.entries(info)) {
      const n = Number(raw)
      out[key] = Number.isFinite(n) ? n : 0
    }
  }
  if (out.all == null && fallbackTotal != null) out.all = fallbackTotal
  return out
}

async function settled<T>(promise: Promise<T>): Promise<T | undefined> {
  try {
    return await promise
  } catch {
    return undefined
  }
}

function buildRank(rows: TabulationRow[], field: "plateNo" | "driverName", top = 6): RankItem[] {
  const map = new Map<string, number>()
  for (const row of rows) {
    const name = String(row[field] ?? "").trim()
    if (!name) continue
    map.set(name, (map.get(name) ?? 0) + 1)
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, top)
    .map(([name, value]) => ({ name, value }))
}

function sumContractAmount(rows: ConsignmentRow[]) {
  return rows.reduce((sum, row) => {
    const n = Number(row.contractAmount)
    return sum + (Number.isFinite(n) ? n : 0)
  }, 0)
}

/**
 * 工作台数据：按角色只请求必要接口；静默刷新；不可见时跳过轮询。
 */
export function useWorkbenchData(companyType?: string): WorkbenchData {
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const [stats, setStats] = useState<WorkbenchStats>(EMPTY_STATS)
  const [recent, setRecent] = useState<WorkbenchRecent>(EMPTY_RECENT)
  const [lists, setLists] = useState<WorkbenchLists>(EMPTY_LISTS)
  const [todos, setTodos] = useState<TodoItem[]>([])
  const [capacity, setCapacity] = useState<CapacityStats>(EMPTY_CAPACITY)
  const [contractInsight, setContractInsight] = useState<ContractInsight>(EMPTY_INSIGHT)

  const fetchIdRef = useRef(0)
  const companyTypeRef = useRef(companyType)
  companyTypeRef.current = companyType

  const load = useCallback(async (silent: boolean) => {
    const fetchId = ++fetchIdRef.current
    const role = getWorkbenchConfig(companyTypeRef.current)
    if (silent) setRefreshing(true)
    else setLoading(true)

    const wantRecent = new Set(role.recents.map((r) => r.kind))
    const needContract = role.showContractDonut || role.showContractInsight || wantRecent.has("contract")
    const nextResource = { ...EMPTY_STATS.resource }
    const nextCapacity: CapacityStats = { ...EMPTY_CAPACITY }

    let orderStat: TablePageResult<OrderRow> | undefined
    let waybillStat: TablePageResult<TabulationRow> | undefined
    let contractStat: TablePageResult<ConsignmentRow> | undefined
    let inTransitStat: TablePageResult<TabulationRow> | undefined
    let carrierRows: TablePageResult<{ carrierId?: string | number; carrierName?: string; carrierType?: string }> | undefined

    const tasks: Array<Promise<unknown>> = [
      settled(orderPageQuery<OrderRow>({ ...(wantRecent.has("order") ? RECENT_PAGE : STAT_PAGE) })).then((res) => {
        orderStat = res
      }),
      settled(
        tabulationPageQuery<TabulationRow>({
          ...(role.showFleetRank ? RANK_PAGE : wantRecent.has("waybill") ? RECENT_PAGE : STAT_PAGE),
        }),
      ).then((res) => {
        waybillStat = res
      }),
    ]

    if (needContract) {
      tasks.push(
        settled(
          csgnContractPageQuery<ConsignmentRow>({
            ...(wantRecent.has("contract") || role.showContractInsight ? CONTRACT_SAMPLE : STAT_PAGE),
          }),
        ).then((res) => {
          contractStat = res
        }),
      )
    }

    if (role.showInTransit) {
      tasks.push(
        settled(
          tabulationPageQuery<TabulationRow>({
            ...IN_TRANSIT_PAGE,
            waybillStatus: TabulationStatus.InTransit,
          }),
        ).then((res) => {
          inTransitStat = res
        }),
      )
    }

    if (role.showCarrierPanel) {
      tasks.push(
        settled(
          carrierPageQuery<{ carrierId?: string | number; carrierName?: string; carrierType?: string }>({
            pageNum: 1,
            pageSize: 8,
          }),
        ).then((res) => {
          carrierRows = res
          nextResource.carrier = res?.total ?? 0
        }),
      )
    }

    if (role.fetchResources.includes("customer")) {
      tasks.push(
        settled(customerPageQuery({ ...STAT_PAGE })).then((res) => {
          nextResource.customer = res?.total ?? 0
        }),
      )
    }

    if (role.showCapacity) {
      tasks.push(
        settled(vehiclePageQuery({ ...STAT_PAGE, status: "0" })).then((res) => {
          nextCapacity.idleVehicles = res?.total ?? 0
          nextResource.vehicle = res?.total ?? nextResource.vehicle
        }),
        settled(availableDrivers({ ...STAT_PAGE })).then((res) => {
          nextCapacity.idleDrivers = res?.total ?? 0
        }),
        settled(occupiedDriverIds()).then((res) => {
          nextCapacity.occupiedDrivers = Array.isArray(res) ? res.length : 0
        }),
      )
    }

    await Promise.all(tasks)
    if (fetchId !== fetchIdRef.current) return

    const waybillRows = waybillStat?.rows ?? []
    const contractRows = contractStat?.rows ?? []
    const nextStats: WorkbenchStats = {
      order: toCountMap(orderStat?.totalInfo, orderStat?.total),
      waybill: toCountMap(waybillStat?.totalInfo, waybillStat?.total),
      contract: toCountMap(contractStat?.totalInfo, contractStat?.total),
      resource: nextResource,
    }
    const insight = role.showContractInsight
      ? buildContractInsight(nextStats, sumContractAmount(contractRows), contractRows.length)
      : EMPTY_INSIGHT

    setStats(nextStats)
    setRecent({
      orders: wantRecent.has("order") ? orderStat?.rows ?? [] : [],
      waybills: wantRecent.has("waybill") ? waybillRows.slice(0, 10) : [],
      contracts: wantRecent.has("contract") ? contractRows.slice(0, 10) : [],
    })
    setLists({
      carriers: (carrierRows?.rows ?? []).map((row, index) => ({
        id: row.carrierId ?? `${row.carrierName ?? "c"}-${index}`,
        name: row.carrierName || "-",
        type: row.carrierType,
      })),
      vehicleRank: role.showFleetRank ? buildRank(waybillRows, "plateNo") : [],
      driverRank: role.showFleetRank ? buildRank(waybillRows, "driverName") : [],
      inTransit: role.showInTransit ? inTransitStat?.rows ?? [] : [],
    })
    setTodos(buildTodos(role, nextStats))
    setCapacity(role.showCapacity ? nextCapacity : EMPTY_CAPACITY)
    setContractInsight(insight)
    setUpdatedAt(Date.now())
    setLoading(false)
    setRefreshing(false)
  }, [])

  useEffect(() => {
    void load(false)
    const timer = window.setInterval(() => {
      if (document.visibilityState === "hidden") return
      void load(true)
    }, REALTIME_UPDATE_INTERVAL_MS)
    return () => {
      fetchIdRef.current += 1
      window.clearInterval(timer)
    }
  }, [load, companyType])

  return {
    loading,
    refreshing,
    updatedAt,
    stats,
    recent,
    lists,
    todos,
    capacity,
    contractInsight,
    refresh: () => {
      void load(true)
    },
  }
}
