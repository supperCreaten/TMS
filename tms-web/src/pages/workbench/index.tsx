import { useMemo } from "react"
import { useSelector } from "react-redux"
import ContentSection from "@/components/ContentSection"
import type { SessionUser } from "@/interface"
import { selectUserScope } from "@/store/modules/user"
import { getWorkbenchConfig } from "./config"
import { resolveOrgType } from "./helpers"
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
  WaybillStatusPanel,
  WelcomeHero,
} from "./widgets"
import "./workbench.css"

/**
 * 工作台：按组织类型差异展示；含待办、运力、在途、合同待签。
 */
export default function WorkbenchPage() {
  const { permissions, companyType } = useSelector(selectUserScope)
  const userInfo = useSelector((state: { user: { userInfo?: SessionUser } }) => state.user.userInfo)
  const data = useWorkbenchData(companyType)
  const orgType = resolveOrgType(companyType)
  const config = useMemo(() => getWorkbenchConfig(orgType), [orgType])
  const displayName =
    userInfo?.account || userInfo?.realName || userInfo?.userName || userInfo?.name || "同事"

  const showOpsRow = config.showTodoInbox || config.showCapacity || config.showContractInsight
  const showTransitRow = config.showInTransit || config.showFleetRank

  return (
    <ContentSection isContentFullCard={false} isFull loading={data.loading}>
      <ContentSection.Content>
        <div className="wb-page">
          <WelcomeHero
            displayName={displayName}
            companyName={userInfo?.companyName}
            orgType={orgType}
            subtitle={config.subtitle}
            updatedAt={data.updatedAt}
            refreshing={data.refreshing}
            onRefresh={data.refresh}
          />

          <div className="wb-row wb-row--top">
            <OrderOverview cards={config.orderCards} stats={data.stats} />
            <WaybillStatusPanel stats={data.stats} />
          </div>

          {showOpsRow ? (
            <div className="wb-row wb-row--ops">
              {config.showTodoInbox ? <TodoInbox items={data.todos} /> : null}
              {config.showCapacity ? <CapacityPanel capacity={data.capacity} /> : null}
              {config.showContractInsight ? <ContractInsightPanel insight={data.contractInsight} /> : null}
            </div>
          ) : null}

          <div className="wb-row wb-row--mid">
            {config.showCarrierPanel ? <CarrierPanel stats={data.stats} lists={data.lists} /> : null}
            <WaybillOverview stats={data.stats} />
            {config.showContractDonut ? <ContractOverview stats={data.stats} /> : null}
            {!config.showCarrierPanel && !config.showContractDonut ? (
              <QuickEntry actions={config.actions} permissions={permissions} />
            ) : null}
          </div>

          {showTransitRow ? (
            <div className="wb-row wb-row--transit">
              {config.showInTransit ? <InTransitPanel rows={data.lists.inTransit} /> : null}
              {config.showFleetRank ? <FleetRankPanel lists={data.lists} /> : null}
            </div>
          ) : null}

          <div className="wb-row wb-row--bottom">
            {config.showCarrierPanel || config.showContractDonut ? (
              <QuickEntry actions={config.actions} permissions={permissions} />
            ) : null}
            <div className="wb-recent-grid">
              {config.recents.map((slot) => (
                <RecentList key={`${slot.kind}-${slot.path}`} slot={slot} recent={data.recent} />
              ))}
            </div>
          </div>
        </div>
      </ContentSection.Content>
    </ContentSection>
  )
}
