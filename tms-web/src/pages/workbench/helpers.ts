import dayjs from "dayjs"
import { CARRIER, CUSTOMER, PLATFORM } from "@/utils/enum/company"
import { ContractStatus } from "@/interface/contract/status"
import type { TabulationRow } from "@/interface/tabulation"
import type {
  CapacityStats,
  ContractInsight,
  KpiTone,
  TodoItem,
  WorkbenchOrgType,
  WorkbenchRoleConfig,
  WorkbenchStats,
} from "./types"

export function formatCount(value: number) {
  if (!Number.isFinite(value)) return "0"
  if (value >= 10000) return `${(value / 10000).toFixed(value >= 100000 ? 0 : 1)}万`
  return value.toLocaleString("zh-CN")
}

export function formatAmount(value: number) {
  if (!Number.isFinite(value) || value <= 0) return "¥0"
  if (value >= 10000) return `¥${(value / 10000).toFixed(value >= 100000 ? 0 : 1)}万`
  return `¥${value.toLocaleString("zh-CN", { maximumFractionDigits: 2 })}`
}

export function resolveOrgType(companyType?: string): WorkbenchOrgType {
  if (companyType === CUSTOMER || companyType === CARRIER) return companyType
  return PLATFORM
}

export function rateOf(part: number, total: number) {
  const base = Math.max(total, 1)
  return Math.round((part / base) * 10000) / 100
}

export function finishRate(stats: WorkbenchStats, bucket: "waybill" | "contract", signedKey: string) {
  return rateOf(stats[bucket][signedKey] ?? 0, stats[bucket].all ?? 0)
}

export function countOf(map: Record<string, number>, key: string) {
  return map[key] ?? 0
}

export function buildTodos(role: WorkbenchRoleConfig, stats: WorkbenchStats): TodoItem[] {
  if (!role.showTodoInbox) return []
  const items: TodoItem[] = [
    {
      id: "pending_accept",
      label: "待接单",
      hint: "订单待接",
      count: countOf(stats.order, "pending_accept"),
      path: "/order",
      tone: "amber",
    },
  ]
  if (role.orgType !== CUSTOMER) {
    items.push({
      id: "accepted",
      label: "待调度",
      hint: "已接单待派车",
      count: countOf(stats.order, "accepted"),
      path: "/order",
      tone: "brand",
    })
  }
  items.push({
    id: "pending_depart",
    label: "待发车",
    hint: "订单待发车",
    count: countOf(stats.order, "pending_depart"),
    path: "/order",
    tone: "cyan",
  })
  if (role.showContractInsight) {
    items.push({
      id: "contract_sign",
      label: "合同待签",
      hint: "待甲/乙/双方签署",
      count:
        countOf(stats.contract, ContractStatus.PendingBoth)
        + countOf(stats.contract, ContractStatus.PendingA)
        + countOf(stats.contract, ContractStatus.PendingB),
      path: "/contract/consignment",
      tone: "violet",
    })
  }
  return items
}

export function buildContractInsight(
  stats: WorkbenchStats,
  sampleAmount: number,
  sampleCount: number,
): ContractInsight {
  const pendingBoth = countOf(stats.contract, ContractStatus.PendingBoth)
  const pendingA = countOf(stats.contract, ContractStatus.PendingA)
  const pendingB = countOf(stats.contract, ContractStatus.PendingB)
  return {
    pendingBoth,
    pendingA,
    pendingB,
    pendingSign: pendingBoth + pendingA + pendingB,
    signed: countOf(stats.contract, ContractStatus.Signed),
    sampleAmount,
    sampleCount,
  }
}

export const EMPTY_CAPACITY: CapacityStats = {
  idleVehicles: 0,
  idleDrivers: 0,
  occupiedDrivers: 0,
}

/** 发车时间 + 运输时限 → 预计送达 */
export function estimateArriveText(row: TabulationRow) {
  const hours = Number(row.transportLimitHours)
  if (!row.actualShipTime || !Number.isFinite(hours) || hours <= 0) return "-"
  return dayjs(row.actualShipTime).add(hours, "hour").format("MM-DD HH:mm")
}

export function formatShortTime(value?: string) {
  if (!value) return "-"
  const d = dayjs(value)
  return d.isValid() ? d.format("MM-DD HH:mm") : "-"
}

export const TONE_COLOR: Record<KpiTone, string> = {
  brand: "#3b82f6",
  cyan: "#06b6d4",
  amber: "#f59e0b",
  rose: "#f43f5e",
  emerald: "#10b981",
  slate: "#94a3b8",
  violet: "#8b5cf6",
}

export const TONE_SOFT: Record<KpiTone, string> = {
  brand: "#eff6ff",
  cyan: "#ecfeff",
  amber: "#fffbeb",
  rose: "#fff1f2",
  emerald: "#ecfdf5",
  slate: "#f8fafc",
  violet: "#f5f3ff",
}
