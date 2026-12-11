import { CARRIER, CUSTOMER, PLATFORM } from "@/utils/enum/company"
import type { WorkbenchOrgType } from "@/pages/workbench/types"

export type HomePortalLink = {
  id: string
  title: string
  desc: string
  path: string
  tone: "brand" | "cyan" | "amber" | "emerald" | "slate" | "violet"
}

export type HomeRoleConfig = {
  orgType: WorkbenchOrgType
  subtitle: string
  tip: string
  showOnlineStats: boolean
  portals: HomePortalLink[]
}

const PLATFORM_HOME: HomeRoleConfig = {
  orgType: PLATFORM,
  subtitle: "平台运营门户",
  tip: "业务办理请进入工作台；下方可查看系统在线与登录活跃。",
  showOnlineStats: true,
  portals: [
    { id: "workbench", title: "进入工作台", desc: "待办、业务概览与运营分析", path: "/workbench", tone: "brand" },
    { id: "profile", title: "个人中心", desc: "账号资料与安全设置", path: "/personal-center/my-profile", tone: "slate" },
  ],
}

const CUSTOMER_HOME: HomeRoleConfig = {
  orgType: CUSTOMER,
  subtitle: "货主门户",
  tip: "下单、合同与进度请进入工作台处理。",
  showOnlineStats: false,
  portals: [
    { id: "workbench", title: "进入工作台", desc: "我的订单、合同与在途跟踪", path: "/workbench", tone: "emerald" },
    { id: "profile", title: "个人中心", desc: "账号资料与安全设置", path: "/personal-center/my-profile", tone: "slate" },
  ],
}

const CARRIER_HOME: HomeRoleConfig = {
  orgType: CARRIER,
  subtitle: "承运商门户",
  tip: "接单履约与车队分析请进入工作台处理。",
  showOnlineStats: false,
  portals: [
    { id: "workbench", title: "进入工作台", desc: "接单履约、运力与车队分析", path: "/workbench", tone: "amber" },
    { id: "profile", title: "个人中心", desc: "账号资料与安全设置", path: "/personal-center/my-profile", tone: "slate" },
  ],
}

const HOME_MAP: Record<WorkbenchOrgType, HomeRoleConfig> = {
  [PLATFORM]: PLATFORM_HOME,
  [CUSTOMER]: CUSTOMER_HOME,
  [CARRIER]: CARRIER_HOME,
}

export function getHomeConfig(companyType?: string): HomeRoleConfig {
  if (companyType === CUSTOMER || companyType === CARRIER) return HOME_MAP[companyType]
  return HOME_MAP[PLATFORM]
}
