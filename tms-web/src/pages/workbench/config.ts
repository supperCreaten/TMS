import { CARRIER, CUSTOMER, PLATFORM } from "@/utils/enum/company"
import type {
  QuickActionConfig,
  StatusCardDef,
  WorkbenchOrgType,
  WorkbenchRoleConfig,
} from "./types"

/** 订单漏斗：对齐 ORDER_STATUS_TABS（去掉无效 exception） */
const ORDER_CARDS: StatusCardDef[] = [
  { key: "pending_accept", label: "待接单", tone: "amber", bucket: "order" },
  { key: "accepted", label: "已接单", tone: "brand", bucket: "order" },
  { key: "pending_depart", label: "待发车", tone: "cyan", bucket: "order" },
  { key: "in_transit", label: "运输中", tone: "violet", bucket: "order" },
  { key: "signed", label: "已签收", tone: "emerald", bucket: "order" },
  { key: "completed", label: "已完成", tone: "slate", bucket: "order" },
  { key: "rejected", label: "已拒绝", tone: "rose", bucket: "order" },
  { key: "canceled", label: "已取消", tone: "slate", bucket: "order" },
]

const PLATFORM_CONFIG: WorkbenchRoleConfig = {
  orgType: PLATFORM,
  subtitle: "全平台运营总览",
  orderCards: ORDER_CARDS,
  showCarrierPanel: true,
  showFleetRank: true,
  showContractDonut: true,
  showTodoInbox: true,
  showCapacity: true,
  showInTransit: true,
  showContractInsight: true,
  fetchResources: ["customer"],
  actions: [
    { id: "a-order", label: "订单管理", desc: "查看与调度订单", path: "/order", icon: "order", tone: "brand", perms: ["order:list"] },
    { id: "a-create", label: "新建订单", desc: "创建运输订单", path: "/order/create", icon: "create", tone: "emerald", perms: ["order:create"] },
    { id: "a-waybill", label: "运单列表", desc: "跟踪运单进度", path: "/waybill/tabulation", icon: "waybill", tone: "cyan", perms: ["waybill:tabulation:list"] },
    { id: "a-contract", label: "托运合同", desc: "合同签署查看", path: "/contract/consignment", icon: "contract", tone: "amber", perms: ["contract:consignment:list"] },
    { id: "a-customer", label: "客户管理", desc: "客户主数据", path: "/resource/customer", icon: "customer", tone: "emerald", perms: ["resource:customer:list"] },
    { id: "a-carrier", label: "承运商管理", desc: "承运商主数据", path: "/resource/carrier", icon: "carrier", tone: "brand", perms: ["resource:carrier:list"] },
    { id: "a-vehicle", label: "车辆管理", desc: "车辆台账", path: "/resource/vehicle", icon: "vehicle", tone: "cyan", perms: ["resource:vehicle:list"] },
    { id: "a-driver", label: "司机管理", desc: "司机档案", path: "/resource/driver", icon: "driver", tone: "slate", perms: ["resource:driver:list"] },
  ],
  recents: [
    { kind: "order", title: "最新订单", path: "/order" },
    { kind: "waybill", title: "最新运单", path: "/waybill/tabulation" },
  ],
}

const CUSTOMER_CONFIG: WorkbenchRoleConfig = {
  orgType: CUSTOMER,
  subtitle: "本企业货源与合同概览",
  orderCards: ORDER_CARDS,
  showCarrierPanel: false,
  showFleetRank: false,
  showContractDonut: true,
  showTodoInbox: true,
  showCapacity: false,
  showInTransit: true,
  showContractInsight: true,
  fetchResources: [],
  actions: [
    { id: "ca-create", label: "新建订单", desc: "发起运输需求", path: "/order/create", icon: "create", tone: "emerald", perms: ["order:create"] },
    { id: "ca-order", label: "我的订单", desc: "查看订单进度", path: "/order", icon: "order", tone: "brand", perms: ["order:list"] },
    { id: "ca-contract", label: "托运合同", desc: "签署与查看", path: "/contract/consignment", icon: "contract", tone: "amber", perms: ["contract:consignment:list"] },
    { id: "ca-profile", label: "个人中心", desc: "账号与资料", path: "/personal-center/my-profile", icon: "profile", tone: "slate" },
  ],
  recents: [
    { kind: "order", title: "我的最新订单", path: "/order" },
    { kind: "contract", title: "我的最新合同", path: "/contract/consignment" },
  ],
}

const CARRIER_CONFIG: WorkbenchRoleConfig = {
  orgType: CARRIER,
  subtitle: "接单履约与车队概况",
  orderCards: ORDER_CARDS,
  showCarrierPanel: false,
  showFleetRank: true,
  showContractDonut: false,
  showTodoInbox: true,
  showCapacity: true,
  showInTransit: true,
  showContractInsight: true,
  fetchResources: [],
  actions: [
    { id: "ra-order", label: "订单大厅", desc: "接单与调度", path: "/order", icon: "order", tone: "amber", perms: ["order:list"] },
    { id: "ra-waybill", label: "运单列表", desc: "执行与跟踪", path: "/waybill/tabulation", icon: "waybill", tone: "cyan", perms: ["waybill:tabulation:list"] },
    { id: "ra-contract", label: "托运合同", desc: "合同签署查看", path: "/contract/consignment", icon: "contract", tone: "brand", perms: ["contract:consignment:list"] },
    { id: "ra-vehicle", label: "车辆管理", desc: "本企业车辆", path: "/resource/vehicle", icon: "vehicle", tone: "emerald", perms: ["resource:vehicle:list"] },
    { id: "ra-driver", label: "司机管理", desc: "本企业司机", path: "/resource/driver", icon: "driver", tone: "slate", perms: ["resource:driver:list"] },
  ],
  recents: [
    { kind: "order", title: "最新订单", path: "/order" },
    { kind: "waybill", title: "最新运单", path: "/waybill/tabulation" },
  ],
}

const ROLE_MAP: Record<WorkbenchOrgType, WorkbenchRoleConfig> = {
  [PLATFORM]: PLATFORM_CONFIG,
  [CUSTOMER]: CUSTOMER_CONFIG,
  [CARRIER]: CARRIER_CONFIG,
}

export function getWorkbenchConfig(companyType?: string): WorkbenchRoleConfig {
  if (companyType === CUSTOMER || companyType === CARRIER) return ROLE_MAP[companyType]
  return ROLE_MAP[PLATFORM]
}

export function filterActions(actions: QuickActionConfig[], permissions: string[]) {
  if (permissions.includes("*:*:*") || permissions.includes("*")) return actions
  return actions.filter((action) => !action.perms?.length || action.perms.some((p) => permissions.includes(p)))
}
