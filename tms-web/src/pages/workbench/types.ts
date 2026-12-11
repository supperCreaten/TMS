import type { OrderRow } from "@/interface/order"
import type { TabulationRow } from "@/interface/tabulation"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import { CARRIER, CUSTOMER, PLATFORM } from "@/utils/enum/company"

export type WorkbenchOrgType = typeof PLATFORM | typeof CUSTOMER | typeof CARRIER

export type KpiTone = "brand" | "cyan" | "amber" | "rose" | "emerald" | "slate" | "violet"

export type StatusCardDef = {
  key: string
  label: string
  tone: KpiTone
  bucket: "order" | "waybill" | "contract"
}

export type ActionIconKey =
  | "order"
  | "create"
  | "waybill"
  | "contract"
  | "customer"
  | "carrier"
  | "vehicle"
  | "driver"
  | "profile"

export type QuickActionConfig = {
  id: string
  label: string
  desc: string
  path: string
  perms?: string[]
  tone: KpiTone
  icon: ActionIconKey
}

export type RecentKind = "order" | "waybill" | "contract"

export type RecentSlot = {
  kind: RecentKind
  title: string
  path: string
  /** 空列表提示文案 */
  emptyHint?: string
}

export type WorkbenchRoleConfig = {
  orgType: WorkbenchOrgType
  subtitle: string
  orderCards: StatusCardDef[]
  actions: QuickActionConfig[]
  recents: RecentSlot[]
  showCarrierPanel: boolean
  showFleetRank: boolean
  showContractDonut: boolean
  /** 顶部是否展示运单总览环图 */
  showWaybillOverview: boolean
  /** 顶部右侧用合同环图替代运单总览（客户） */
  showContractOnTop: boolean
  /** 待办收件箱 */
  showTodoInbox: boolean
  /** 运力概况（空闲车/司机、占用） */
  showCapacity: boolean
  /** 在途运单快览 */
  showInTransit: boolean
  /** 合同待签 + 金额 */
  showContractInsight: boolean
  /** 仅拉会在 UI 用到的资源总量 */
  fetchResources: Array<"customer" | "carrier" | "vehicle" | "driver">
}

export type WorkbenchStats = {
  order: Record<string, number>
  waybill: Record<string, number>
  contract: Record<string, number>
  resource: {
    customer: number
    carrier: number
    vehicle: number
    driver: number
  }
}

export type RankItem = { name: string; value: number }

export type TodoItem = {
  id: string
  label: string
  hint?: string
  count: number
  path: string
  tone: KpiTone
}

export type CapacityStats = {
  idleVehicles: number
  idleDrivers: number
  occupiedDrivers: number
}

export type ContractInsight = {
  pendingSign: number
  pendingBoth: number
  pendingA: number
  pendingB: number
  signed: number
  /** 近期样本合同金额合计 */
  sampleAmount: number
  sampleCount: number
}

export type WorkbenchRecent = {
  orders: OrderRow[]
  waybills: TabulationRow[]
  contracts: ConsignmentRow[]
}

export type WorkbenchLists = {
  carriers: Array<{ id: string | number; name: string; type?: string }>
  vehicleRank: RankItem[]
  driverRank: RankItem[]
  inTransit: TabulationRow[]
}

export type WorkbenchData = {
  loading: boolean
  refreshing: boolean
  updatedAt: number | null
  stats: WorkbenchStats
  recent: WorkbenchRecent
  lists: WorkbenchLists
  todos: TodoItem[]
  capacity: CapacityStats
  contractInsight: ContractInsight
  refresh: () => void
}
