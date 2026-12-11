import { CARRIER, CUSTOMER, PLATFORM } from "@/utils/enum/company"
import type {
  QuickActionConfig,
  StatusCardDef,
  WorkbenchOrgType,
  WorkbenchRoleConfig,
} from "./types"

/** 平台：完整订单漏斗 */
const PLATFORM_ORDER_CARDS: StatusCardDef[] = [
  { key: "pending_accept", label: "待接单", tone: "amber", bucket: "order" },
  { key: "accepted", label: "已接单", tone: "brand", bucket: "order" },
  { key: "pending_depart", label: "待发车", tone: "cyan", bucket: "order" },
  { key: "in_transit", label: "运输中", tone: "violet", bucket: "order" },
  { key: "signed", label: "已签收", tone: "emerald", bucket: "order" },
  { key: "completed", label: "已完成", tone: "slate", bucket: "order" },
  { key: "rejected", label: "已拒绝", tone: "rose", bucket: "order" },
  { key: "canceled", label: "已取消", tone: "slate", bucket: "order" },
]

/** 客户：关注本企业订单进度 */
const CUSTOMER_ORDER_CARDS: StatusCardDef[] = [
  { key: "pending_accept", label: "待接单", tone: "amber", bucket: "order" },
  { key: "accepted", label: "已接单", tone: "brand", bucket: "order" },
  { key: "pending_depart", label: "待发车", tone: "cyan", bucket: "order" },
  { key: "in_transit", label: "运输中", tone: "violet", bucket: "order" },
  { key: "signed", label: "已签收", tone: "emerald", bucket: "order" },
  { key: "completed", label: "已完成", tone: "slate", bucket: "order" },
]

/** 承运商：关注接单履约 */
const CARRIER_ORDER_CARDS: StatusCardDef[] = [
  { key: "pending_accept", label: "待接单", tone: "amber", bucket: "order" },
  { key: "accepted", label: "待调度", tone: "brand", bucket: "order" },
  { key: "pending_depart", label: "待发车", tone: "cyan", bucket: "order" },
  { key: "in_transit", label: "运输中", tone: "violet", bucket: "order" },
  { key: "signed", label: "已签收", tone: "emerald", bucket: "order" },
  { key: "exception", label: "异常", tone: "rose", bucket: "waybill" },
]

const PLATFORM_CONFIG: WorkbenchRoleConfig = {
  orgType: PLATFORM,
  subtitle: "全平台业务办理与运营分析",
  orderCards: PLATFORM_ORDER_CARDS,
  showCarrierPanel: true,
  showFleetRank: true,
  showContractDonut: true,
  showWaybillOverview: true,
  showContractOnTop: false,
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
    { kind: "order", title: "最新订单", path: "/order", emptyHint: "暂无订单，可去订单管理查看或新建" },
    { kind: "waybill", title: "最新运单", path: "/waybill/tabulation", emptyHint: "暂无运单，完成派车后将在此展示" },
  ],
}

const CUSTOMER_CONFIG: WorkbenchRoleConfig = {
  orgType: CUSTOMER,
  subtitle: "我的货源、合同与在途跟踪",
  orderCards: CUSTOMER_ORDER_CARDS,
  showCarrierPanel: false,
  showFleetRank: false,
  showContractDonut: false,
  showWaybillOverview: false,
  showContractOnTop: true,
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
    { kind: "order", title: "我的最新订单", path: "/order", emptyHint: "还没有订单，可从快捷入口新建" },
    { kind: "contract", title: "我的最新合同", path: "/contract/consignment", emptyHint: "暂无合同，签署后将在此展示" },
  ],
}

const CARRIER_CONFIG: WorkbenchRoleConfig = {
  orgType: CARRIER,
  subtitle: "接单履约、运力与车队表现",
  orderCards: CARRIER_ORDER_CARDS,
  showCarrierPanel: false,
  showFleetRank: true,
  showContractDonut: false,
  showWaybillOverview: true,
  showContractOnTop: false,
  showTodoInbox: true,
  showCapacity: true,
  showInTransit: true,
  showContractInsight: false,
  fetchResources: [],
  actions: [
    { id: "ra-order", label: "订单大厅", desc: "接单与调度", path: "/order", icon: "order", tone: "amber", perms: ["order:list"] },
    { id: "ra-waybill", label: "运单列表", desc: "执行与跟踪", path: "/waybill/tabulation", icon: "waybill", tone: "cyan", perms: ["waybill:tabulation:list"] },
    { id: "ra-vehicle", label: "车辆管理", desc: "本企业车辆", path: "/resource/vehicle", icon: "vehicle", tone: "emerald", perms: ["resource:vehicle:list"] },
    { id: "ra-driver", label: "司机管理", desc: "本企业司机", path: "/resource/driver", icon: "driver", tone: "slate", perms: ["resource:driver:list"] },
  ],
  recents: [
    { kind: "order", title: "最新订单", path: "/order", emptyHint: "暂无待处理订单，可去订单大厅接单" },
    { kind: "waybill", title: "最新运单", path: "/waybill/tabulation", emptyHint: "暂无运单，派车发运后将在此展示" },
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
