import { useMemo } from "react"
import { useSelector } from "react-redux"
import type { SessionUser } from "@/interface"
import { selectUserScope } from "@/store/modules/user"
import { getWorkbenchConfig } from "./config"
import { formatCount, resolveOrgType } from "./helpers"
import { useWorkbenchData } from "./useWorkbenchData"
import {
  CapacityPanel,
  CarrierPanel,
  ContractInsightPanel,
  ContractOverview,
  FleetRankPanel,
  InTransitPanel,
  OrderOverview,
  QuickEntry,
  RecentList,
  TodoInbox,
  WaybillOverview,
  WelcomeHero,
} from "./widgets"
import "./workbench.css"

/**
 * 工作台：按平台 / 客户 / 承运商展示各自相关业务与分析。
 */
export default function WorkbenchPage() {
  const { permissions, companyType } = useSelector(selectUserScope)
  const userInfo = useSelector((state: { user: { userInfo?: SessionUser } }) => state.user.userInfo)
  const data = useWorkbenchData(companyType)
  const orgType = resolveOrgType(companyType)
  const config = useMemo(() => getWorkbenchConfig(orgType), [orgType])
  const showOpsRow = config.showTodoInbox || config.showCapacity || config.showContractInsight
  const showTransitRow = config.showInTransit || config.showFleetRank
  const showMidRow = config.showCarrierPanel || (config.showContractDonut && !config.showContractOnTop)

  const summary = useMemo(() => {
    const parts: string[] = []
    if (config.showTodoInbox) {
      parts.push(`待办 ${formatCount(data.todos.reduce((sum, item) => sum + item.count, 0))} 项`)
    }
    if (orgType !== "customer" || (data.stats.waybill.in_transit ?? 0) > 0) {
      parts.push(`运输中 ${formatCount(data.stats.waybill.in_transit ?? 0)} 单`)
    }
    if (config.showContractInsight) {
      parts.push(`待签合同 ${formatCount(data.contractInsight.pendingSign)} 份`)
    }
    if (config.showCapacity) {
      parts.push(`可派车辆 ${formatCount(data.capacity.idleVehicles)}`)
    }
    return parts.join(" · ")
  }, [
    config,
    orgType,
    data.todos,
    data.stats.waybill.in_transit,
    data.contractInsight.pendingSign,
    data.capacity.idleVehicles,
  ])

  const tip =
    orgType === "customer"
      ? "聚焦本企业订单、合同签署与在途货物"
      : orgType === "carrier"
        ? "聚焦接单履约、运力调度与车队表现"
        : "聚焦全平台待办、运力与运营分析"

  const topRight = config.showContractOnTop ? (
    <ContractOverview stats={data.stats} />
  ) : config.showWaybillOverview ? (
    <WaybillOverview stats={data.stats} />
  ) : null

  return (
    <div className="wb-page">
      <WelcomeHero
        scope="工作台"
        displayName={userInfo?.userName || userInfo?.account || "同事"}
        companyName={userInfo?.companyName}
        orgType={orgType}
        subtitle={config.subtitle}
        tip={tip}
        summary={summary}
        updatedAt={data.updatedAt}
        refreshing={data.refreshing}
        onRefresh={data.refresh}
      />

      <div className="wb-row wb-row--top">
        <OrderOverview cards={config.orderCards} stats={data.stats} />
        {topRight}
      </div>

      {showOpsRow ? (
        <div className="wb-row wb-row--ops">
          {config.showTodoInbox ? <TodoInbox items={data.todos} /> : null}
          {config.showCapacity ? <CapacityPanel capacity={data.capacity} /> : null}
          {config.showContractInsight ? <ContractInsightPanel insight={data.contractInsight} /> : null}
        </div>
      ) : null}

      <div className="wb-row wb-row--bottom">
        <QuickEntry actions={config.actions} permissions={permissions} />
        <div className="wb-recent-grid">
          {config.recents.map((slot) => (
            <RecentList key={`${slot.kind}-${slot.path}`} slot={slot} recent={data.recent} />
          ))}
        </div>
      </div>

      {showMidRow ? (
        <div className="wb-row wb-row--mid">
          {config.showCarrierPanel ? <CarrierPanel stats={data.stats} lists={data.lists} /> : null}
          {config.showContractDonut && !config.showContractOnTop ? <ContractOverview stats={data.stats} /> : null}
        </div>
      ) : null}

      {showTransitRow ? (
        <div className="wb-row wb-row--transit">
          {config.showInTransit ? <InTransitPanel rows={data.lists.inTransit} /> : null}
          {config.showFleetRank ? <FleetRankPanel lists={data.lists} /> : null}
        </div>
      ) : null}
    </div>
  )
}
