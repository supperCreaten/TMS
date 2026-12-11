import { memo, useMemo, type CSSProperties, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import { Button, Tag } from "tdesign-react"
import {
  AddIcon,
  ChevronRightIcon,
  FileIcon,
  RefreshIcon,
  RootListIcon,
  UserIcon,
  UserTransmitIcon,
  VehicleIcon,
} from "tdesign-icons-react"
import dayjs from "dayjs"
import { cn } from "@/utils/methods"
import { companyTypeLabel } from "@/utils/org"
import { getOrderStatusTagTheme } from "@/pages/order/constants"
import { getTabulationStatusTagTheme } from "@/pages/waybill/tabulation/constants"
import { getContractStatusLabel } from "@/interface/contract/status"
import type { OrderRow } from "@/interface/order"
import type { TabulationRow } from "@/interface/tabulation"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import { filterActions } from "./config"
import { DonutChart, RankBars } from "./charts"
import {
  TONE_COLOR,
  TONE_SOFT,
  estimateArriveText,
  finishRate,
  formatAmount,
  formatCount,
  formatShortTime,
  rateOf,
} from "./helpers"
import type {
  ActionIconKey,
  CapacityStats,
  ContractInsight,
  QuickActionConfig,
  RecentSlot,
  StatusCardDef,
  TodoItem,
  WorkbenchLists,
  WorkbenchOrgType,
  WorkbenchRecent,
  WorkbenchStats,
} from "./types"

const ACTION_ICON: Record<ActionIconKey, ReactNode> = {
  order: <RootListIcon />,
  create: <AddIcon />,
  waybill: <VehicleIcon />,
  contract: <FileIcon />,
  customer: <UserIcon />,
  carrier: <UserTransmitIcon />,
  vehicle: <VehicleIcon />,
  driver: <UserIcon />,
  profile: <UserIcon />,
}

const WEEKDAYS = ["日", "一", "二", "三", "四", "五", "六"] as const

const WAYBILL_DONUT_META = [
  { key: "pending_dispatch", name: "待派车", color: "#3b82f6" },
  { key: "pending_depart", name: "待发车", color: "#22c55e" },
  { key: "in_transit", name: "运输中", color: "#f59e0b" },
  { key: "signed", name: "已签收", color: "#8b5cf6" },
  { key: "exception", name: "异常", color: "#f43f5e" },
  { key: "canceled", name: "已取消", color: "#94a3b8" },
] as const

const CONTRACT_DONUT_META = [
  { key: "0", name: "待双方签署", color: "#f59e0b" },
  { key: "1", name: "待甲方签署", color: "#06b6d4" },
  { key: "2", name: "待乙方签署", color: "#3b82f6" },
  { key: "3", name: "已签署", color: "#10b981" },
  { key: "4", name: "变更中", color: "#a78bfa" },
  { key: "5", name: "已作废", color: "#94a3b8" },
] as const

function greetingByHour(hour: number) {
  if (hour < 6) return "夜深了"
  if (hour < 12) return "上午好"
  if (hour < 14) return "中午好"
  if (hour < 18) return "下午好"
  return "晚上好"
}

function PanelHead({
  title,
  extra,
  linkText,
  onLink,
}: {
  title: string
  extra?: ReactNode
  linkText?: string
  onLink?: () => void
}) {
  return (
    <header className="wb-panel__head">
      <div className="wb-panel__title">
        <span className="wb-panel__bar" aria-hidden />
        <h2>{title}</h2>
      </div>
      <div className="wb-panel__extra">
        {extra}
        {linkText && onLink ? (
          <button type="button" className="wb-link" onClick={onLink}>
            {linkText}
            <ChevronRightIcon />
          </button>
        ) : null}
      </div>
    </header>
  )
}

function StatusBars({
  data,
}: {
  data: Array<{ name: string; value: number; color: string }>
}) {
  const max = Math.max(...data.map((item) => item.value), 1)
  return (
    <ul className="wb-status-bars">
      {data.map((item) => (
        <li key={item.name}>
          <div className="wb-hbar__meta">
            <span>
              <i style={{ background: item.color }} aria-hidden />
              {item.name}
            </span>
            <strong>{formatCount(item.value)}</strong>
          </div>
          <div className="wb-hbar__track">
            <span
              style={{
                width: `${Math.max(item.value > 0 ? 6 : 0, Math.round((item.value / max) * 100))}%`,
                background: item.color,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export const WelcomeHero = memo(function WelcomeHero(props: {
  displayName: string
  companyName?: string
  orgType: WorkbenchOrgType
  subtitle: string
  /** 页面范围标签，如「首页」「工作台」 */
  scope?: string
  /** 角色提示语 */
  tip?: string
  /** 今日摘要一行 */
  summary?: string
  updatedAt: number | null
  refreshing?: boolean
  showRefresh?: boolean
  onRefresh?: () => void
}) {
  const {
    displayName,
    companyName,
    orgType,
    subtitle,
    scope = "工作台",
    tip,
    summary,
    updatedAt,
    refreshing = false,
    showRefresh = true,
    onRefresh,
  } = props
  const now = dayjs()
  return (
    <section className="wb-hero">
      <div>
        <div className="wb-hero__eyebrow">
          {scope} · {companyTypeLabel(orgType)}
        </div>
        <h1 className="wb-hero__title">
          {greetingByHour(now.hour())}，{displayName}
        </h1>
        <p className="wb-hero__desc">
          {companyName ? `${companyName} · ` : ""}
          {subtitle}
        </p>
        {tip ? <p className="wb-hero__tip">{tip}</p> : null}
        {summary ? <p className="wb-hero__summary">{summary}</p> : null}
      </div>
      <div className="wb-hero__meta">
        <div className="wb-hero__time">
          <strong>{now.format("YYYY年MM月DD日")}</strong>
          <span>星期{WEEKDAYS[now.day()]}</span>
          {updatedAt ? <span>更新于 {dayjs(updatedAt).format("HH:mm:ss")}</span> : null}
        </div>
        {showRefresh && onRefresh ? (
          <Button size="small" variant="outline" theme="primary" loading={refreshing} icon={<RefreshIcon />} onClick={onRefresh}>
            刷新
          </Button>
        ) : null}
      </div>
    </section>
  )
})

export { OnlineStatsPanel } from "./onlineStatsPanel"

export const AnalyticsToolbar = memo(function AnalyticsToolbar(props: {
  title: string
  subtitle?: string
  updatedAt: number | null
  refreshing: boolean
  onRefresh: () => void
}) {
  const { title, subtitle, updatedAt, refreshing, onRefresh } = props
  return (
    <header className="wb-analytics-bar">
      <div>
        <h1 className="wb-analytics-bar__title">{title}</h1>
        {subtitle ? <p className="wb-analytics-bar__desc">{subtitle}</p> : null}
      </div>
      <div className="wb-analytics-bar__meta">
        {updatedAt ? <span>更新于 {dayjs(updatedAt).format("HH:mm:ss")}</span> : null}
        <Button size="small" variant="outline" theme="primary" loading={refreshing} icon={<RefreshIcon />} onClick={onRefresh}>
          刷新
        </Button>
      </div>
    </header>
  )
})

export const OrderOverview = memo(function OrderOverview({
  cards,
  stats,
}: {
  cards: StatusCardDef[]
  stats: WorkbenchStats
}) {
  const navigate = useNavigate()
  return (
    <article className="wb-panel wb-order-overview">
      <PanelHead title="订单概览" linkText="查看详情" onLink={() => navigate("/order")} />
      <div className="wb-order-overview__body">
        <button type="button" className="wb-order-hero" onClick={() => navigate("/order")}>
          <span>全部订单</span>
          <strong>{formatCount(stats.order.all ?? 0)}</strong>
        </button>
        <div className="wb-order-cards">
          {cards.map((card) => {
            const value = stats[card.bucket][card.key] ?? 0
            return (
              <button
                key={card.key}
                type="button"
                className="wb-order-card"
                style={{ background: TONE_SOFT[card.tone], color: TONE_COLOR[card.tone] }}
                onClick={() => navigate("/order")}
              >
                <div className="wb-order-card__top">
                  <strong>{formatCount(value)}</strong>
                  <i style={{ background: TONE_COLOR[card.tone] }} aria-hidden />
                </div>
                <span>{card.label}</span>
              </button>
            )
          })}
        </div>
      </div>
    </article>
  )
})

export const WaybillStatusPanel = memo(function WaybillStatusPanel({ stats }: { stats: WorkbenchStats }) {
  const navigate = useNavigate()
  const all = stats.waybill.all ?? 0
  const exception = stats.waybill.exception ?? 0
  const inTransit = stats.waybill.in_transit ?? 0
  const normal = Math.max(all - exception, 0)
  const max = Math.max(normal, exception, inTransit, 1)
  const rate = finishRate(stats, "waybill", "signed")
  const donutData = useMemo(
    () => [
      { name: "已签收", value: stats.waybill.signed ?? 0, color: "#3b82f6" },
      { name: "其余", value: Math.max(all - (stats.waybill.signed ?? 0), 0), color: "#e2e8f0" },
    ],
    [all, stats.waybill.signed],
  )
  const bars = [
    { label: "正常", value: normal, color: "linear-gradient(90deg, #fb923c, #fdba74)" },
    { label: "异常", value: exception, color: "linear-gradient(90deg, #f43f5e, #fb7185)" },
    { label: "运输中", value: inTransit, color: "linear-gradient(90deg, #34d399, #6ee7b7)" },
  ]

  return (
    <article className="wb-panel wb-panel--waybill-status">
      <PanelHead title="运单状态" linkText="查看详情" onLink={() => navigate("/waybill/tabulation")} />
      <div className="wb-waybill-status">
        <div className="wb-waybill-status__bars">
          {bars.map((bar) => (
            <div key={bar.label} className="wb-hbar">
              <div className="wb-hbar__meta">
                <span>{bar.label}</span>
                <strong>{formatCount(bar.value)}</strong>
              </div>
              <div className="wb-hbar__track">
                <span style={{ width: `${Math.round((bar.value / max) * 100)}%`, background: bar.color }} />
              </div>
            </div>
          ))}
        </div>
        <DonutChart total={all} height={160} centerText={`${rate}%`} centerSub="完成率" data={donutData} />
      </div>
    </article>
  )
})

export const TodoInbox = memo(function TodoInbox({ items }: { items: TodoItem[] }) {
  const navigate = useNavigate()
  const total = items.reduce((sum, item) => sum + item.count, 0)
  return (
    <article className="wb-panel">
      <PanelHead
        title="待办收件箱"
        extra={<span>{formatCount(total)} 项</span>}
        linkText="去处理"
        onLink={() => navigate(items.find((item) => item.count > 0)?.path || "/order")}
      />
      {!items.length ? (
        <div className="wb-empty">
          <p>暂无待办，去看看订单进度吧</p>
          <button type="button" className="wb-link" onClick={() => navigate("/order")}>
            去订单
            <ChevronRightIcon />
          </button>
        </div>
      ) : (
        <ul className="wb-todo-list">
          {items.map((item) => (
            <li key={item.id}>
              <button type="button" className="wb-todo-item" onClick={() => navigate(item.path)}>
                <i style={{ background: TONE_COLOR[item.tone] }} aria-hidden />
                <div className="wb-todo-item__copy">
                  <strong>{item.label}</strong>
                  {item.hint ? <em>{item.hint}</em> : null}
                </div>
                <span
                  className={cn("wb-todo-item__count", item.count > 0 && "is-hot")}
                  style={item.count > 0 ? { color: TONE_COLOR[item.tone] } : undefined}
                >
                  {formatCount(item.count)}
                </span>
                <ChevronRightIcon />
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
})

export const CapacityPanel = memo(function CapacityPanel({ capacity }: { capacity: CapacityStats }) {
  const navigate = useNavigate()
  const cards = [
    { label: "可派车辆", value: capacity.idleVehicles, path: "/resource/vehicle", tone: "cyan" as const },
    { label: "可派司机", value: capacity.idleDrivers, path: "/resource/driver", tone: "emerald" as const },
    { label: "占用司机", value: capacity.occupiedDrivers, path: "/waybill/tabulation", tone: "amber" as const },
  ]
  const driverPool = capacity.idleDrivers + capacity.occupiedDrivers
  const occupyRate = rateOf(capacity.occupiedDrivers, driverPool)
  const pairable = Math.min(capacity.idleVehicles, capacity.idleDrivers)
  const vehicleShare = rateOf(capacity.idleVehicles, Math.max(capacity.idleVehicles, capacity.idleDrivers, 1))
  const driverShare = rateOf(capacity.idleDrivers, Math.max(capacity.idleVehicles, capacity.idleDrivers, 1))
  const health =
    occupyRate >= 80 ? { label: "运力紧张", tone: "rose" as const, tip: "在途占用偏高，留意调度缺口" }
    : occupyRate >= 45 ? { label: "运力适中", tone: "amber" as const, tip: "可维持当前派车节奏" }
    : { label: "运力充裕", tone: "emerald" as const, tip: "空闲车驾充足，可承接新单" }
  const bottleneck =
    capacity.idleVehicles === capacity.idleDrivers ? "车驾匹配"
    : capacity.idleVehicles < capacity.idleDrivers ? "车辆偏少"
    : "司机偏少"

  return (
    <article className="wb-panel">
      <PanelHead title="运力概况" linkText="车辆台账" onLink={() => navigate("/resource/vehicle")} />
      <div className="wb-capacity-grid">
        {cards.map((card) => (
          <button
            key={card.label}
            type="button"
            className="wb-capacity-card"
            style={{ background: TONE_SOFT[card.tone], color: TONE_COLOR[card.tone] }}
            onClick={() => navigate(card.path)}
          >
            <em>{card.label}</em>
            <strong>{formatCount(card.value)}</strong>
          </button>
        ))}
      </div>
      <div className="wb-capacity-foot">
        <div className="wb-capacity-health">
          <span className="wb-capacity-health__tag" style={{ color: TONE_COLOR[health.tone], background: TONE_SOFT[health.tone] }}>
            {health.label}
          </span>
          <em>{health.tip}</em>
        </div>
        <div className="wb-capacity-metric">
          <div className="wb-hbar__meta">
            <span>司机占用率</span>
            <strong>{occupyRate}%</strong>
          </div>
          <div className="wb-hbar__track">
            <span
              style={{
                width: `${Math.max(occupyRate > 0 ? 8 : 0, Math.round(occupyRate))}%`,
                background: TONE_COLOR[health.tone],
              }}
            />
          </div>
        </div>
        <div className="wb-capacity-metric">
          <div className="wb-hbar__meta">
            <span>可派车驾配比</span>
            <strong>{bottleneck}</strong>
          </div>
          <div className="wb-capacity-compare">
            <div className="wb-capacity-compare__row">
              <em>车</em>
              <div className="wb-hbar__track">
                <span style={{ width: `${Math.max(vehicleShare > 0 ? 8 : 0, Math.round(vehicleShare))}%`, background: TONE_COLOR.cyan }} />
              </div>
              <strong>{formatCount(capacity.idleVehicles)}</strong>
            </div>
            <div className="wb-capacity-compare__row">
              <em>驾</em>
              <div className="wb-hbar__track">
                <span style={{ width: `${Math.max(driverShare > 0 ? 8 : 0, Math.round(driverShare))}%`, background: TONE_COLOR.emerald }} />
              </div>
              <strong>{formatCount(capacity.idleDrivers)}</strong>
            </div>
          </div>
        </div>
        <button type="button" className="wb-capacity-pair" onClick={() => navigate("/order")}>
          <span>当前可组队派车</span>
          <strong>{formatCount(pairable)} 组</strong>
        </button>
      </div>
    </article>
  )
})

export const ContractInsightPanel = memo(function ContractInsightPanel({
  insight,
}: {
  insight: ContractInsight
}) {
  const navigate = useNavigate()
  const segments = [
    { label: "待双方", value: insight.pendingBoth, color: "#f59e0b" },
    { label: "待甲方", value: insight.pendingA, color: "#06b6d4" },
    { label: "待乙方", value: insight.pendingB, color: "#3b82f6" },
  ]
  const maxPending = Math.max(...segments.map((s) => s.value), 1)
  return (
    <article className="wb-panel">
      <PanelHead title="合同待签与金额" linkText="去签署" onLink={() => navigate("/contract/consignment")} />
      <div className="wb-contract-insight__kpi">
        <div>
          <em>待签署</em>
          <strong>{formatCount(insight.pendingSign)}</strong>
        </div>
        <div>
          <em>已签署</em>
          <strong>{formatCount(insight.signed)}</strong>
        </div>
        <div>
          <em>近期样本金额</em>
          <strong>{formatAmount(insight.sampleAmount)}</strong>
          <span>{insight.sampleCount} 份样本</span>
        </div>
      </div>
      <ul className="wb-contract-insight__bars">
        {segments.map((seg) => (
          <li key={seg.label}>
            <div className="wb-hbar__meta">
              <span>{seg.label}</span>
              <strong>{formatCount(seg.value)}</strong>
            </div>
            <div className="wb-hbar__track">
              <span style={{ width: `${Math.max(6, Math.round((seg.value / maxPending) * 100))}%`, background: seg.color }} />
            </div>
          </li>
        ))}
      </ul>
    </article>
  )
})

export const InTransitPanel = memo(function InTransitPanel({ rows }: { rows: TabulationRow[] }) {
  const navigate = useNavigate()
  return (
    <article className="wb-panel">
      <PanelHead
        title="在途运单"
        extra={<span>{formatCount(rows.length)} 条</span>}
        linkText="全部在途"
        onLink={() => navigate("/waybill/tabulation")}
      />
      {!rows.length ? (
        <div className="wb-empty">
          <p>暂无在途运单</p>
          <button type="button" className="wb-link" onClick={() => navigate("/waybill/tabulation")}>
            去运单列表
            <ChevronRightIcon />
          </button>
        </div>
      ) : (
        <ul className="wb-transit-list">
          {rows.map((row) => (
            <li key={row.waybillId}>
              <button
                type="button"
                className="wb-transit-row"
                onClick={() => navigate("/waybill/tabulation")}
              >
                <div className="wb-transit-row__main">
                  <strong>{row.plateNo || row.waybillNo || "-"}</strong>
                  <em>{row.driverName || "未绑定司机"} · {row.waybillNo || "-"}</em>
                </div>
                <div className="wb-transit-row__meta">
                  <span>发车 {formatShortTime(row.actualShipTime)}</span>
                  <span>预计 {estimateArriveText(row)}</span>
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
})

export const WaybillOverview = memo(function WaybillOverview({ stats }: { stats: WorkbenchStats }) {
  const navigate = useNavigate()
  const data = useMemo(
    () => WAYBILL_DONUT_META.map((item) => ({
      name: item.name,
      value: stats.waybill[item.key] ?? 0,
      color: item.color,
    })),
    [stats.waybill],
  )
  const total = stats.waybill.all ?? data.reduce((sum, item) => sum + item.value, 0)

  return (
    <article className="wb-panel">
      <PanelHead title="运单总览" linkText="查看详情" onLink={() => navigate("/waybill/tabulation")} />
      <DonutChart total={total} totalLabel="运单总量" data={data} height={148} />
      <StatusBars data={data} />
    </article>
  )
})

export const ContractOverview = memo(function ContractOverview({ stats }: { stats: WorkbenchStats }) {
  const navigate = useNavigate()
  const total = stats.contract.all ?? 0
  const rate = finishRate(stats, "contract", "3")
  const data = useMemo(
    () => CONTRACT_DONUT_META.map((item) => ({
      name: item.name,
      value: stats.contract[item.key] ?? 0,
      color: item.color,
    })),
    [stats.contract],
  )

  return (
    <article className="wb-panel">
      <PanelHead title="合同签署" linkText="查看详情" onLink={() => navigate("/contract/consignment")} />
      <DonutChart total={total} height={148} centerText={`${rate}%`} centerSub="签署率" data={data} />
      <StatusBars data={data} />
    </article>
  )
})

export const CarrierPanel = memo(function CarrierPanel({
  stats,
  lists,
}: {
  stats: WorkbenchStats
  lists: WorkbenchLists
}) {
  const navigate = useNavigate()
  return (
    <article className="wb-panel">
      <PanelHead title="承运商情况" linkText="查看全部" onLink={() => navigate("/resource/carrier")} />
      <div className="wb-carrier-stats">
        <div className="wb-carrier-stat">
          <em>承运商数</em>
          <strong>{formatCount(stats.resource.carrier)}</strong>
        </div>
        <div className="wb-carrier-stat">
          <em>客户数</em>
          <strong>{formatCount(stats.resource.customer)}</strong>
        </div>
      </div>
      <div className="wb-rank-title">承运商列表</div>
      <ul className="wb-carrier-list">
        {!lists.carriers.length ? (
          <li className="wb-empty">暂无承运商数据</li>
        ) : (
          lists.carriers.map((item, index) => (
            <li key={item.id}>
              <span className={cn("wb-rank-no", index < 3 && `is-top-${index + 1}`)}>{index + 1}</span>
              <div>
                <strong>{item.name}</strong>
                <em>{item.type || "承运商"}</em>
              </div>
            </li>
          ))
        )}
      </ul>
    </article>
  )
})

export const FleetRankPanel = memo(function FleetRankPanel({ lists }: { lists: WorkbenchLists }) {
  const hasVehicle = lists.vehicleRank.length > 0
  const hasDriver = lists.driverRank.length > 0
  if (!hasVehicle && !hasDriver) return null
  return (
    <article className="wb-panel wb-panel--fleet">
      <PanelHead title="车队活跃排名" extra={<span>近样本</span>} />
      <div className={cn("wb-fleet-grid", !(hasVehicle && hasDriver) && "is-single")}>
        {hasVehicle ? (
          <div className="wb-fleet-col">
            <div className="wb-rank-title">车辆运单</div>
            <RankBars items={lists.vehicleRank} unit="单" />
          </div>
        ) : null}
        {hasDriver ? (
          <div className="wb-fleet-col">
            <div className="wb-rank-title">司机接单</div>
            <RankBars items={lists.driverRank} unit="单" />
          </div>
        ) : null}
      </div>
    </article>
  )
})

export const QuickEntry = memo(function QuickEntry({
  actions,
  permissions,
}: {
  actions: QuickActionConfig[]
  permissions: string[]
}) {
  const navigate = useNavigate()
  const visible = useMemo(() => filterActions(actions, permissions), [actions, permissions])
  if (!visible.length) return null
  return (
    <article className="wb-panel">
      <PanelHead title="快捷入口" />
      <div className="wb-actions">
        {visible.map((action) => (
          <button
            key={action.id}
            type="button"
            className={cn("wb-action", `wb-action--${action.tone}`)}
            onClick={() => navigate(action.path)}
          >
            <span className="wb-action__icon">{ACTION_ICON[action.icon]}</span>
            <span className="wb-action__copy">
              <strong>{action.label}</strong>
              <em>{action.desc}</em>
            </span>
          </button>
        ))}
      </div>
    </article>
  )
})

function contractTheme(status?: string): "warning" | "primary" | "success" | "default" {
  if (status === "0" || status === "4") return "warning"
  if (status === "1" || status === "2") return "primary"
  if (status === "3") return "success"
  return "default"
}

function renderRecentRows(
  kind: RecentSlot["kind"],
  rows: WorkbenchRecent[keyof WorkbenchRecent],
  path: string,
  navigate: ReturnType<typeof useNavigate>,
  keyPrefix = "",
) {
  if (kind === "order") {
    return (rows as OrderRow[]).map((row) => (
      <li key={`${keyPrefix}${row.orderId}`}>
        <button
          type="button"
          className="wb-recent__row"
          tabIndex={keyPrefix ? -1 : undefined}
          onClick={() => navigate(`/order/detail/?orderId=${row.orderId}`)}
        >
          <div className="wb-recent__main">
            <strong>{row.orderNo || "-"}</strong>
            <em>{[row.customerName, row.carrierName].filter(Boolean).join(" · ") || "—"}</em>
          </div>
          <Tag theme={getOrderStatusTagTheme(row.orderStatus)} variant="light" size="small">
            {row.orderStatusText || "-"}
          </Tag>
        </button>
      </li>
    ))
  }

  if (kind === "waybill") {
    return (rows as TabulationRow[]).map((row) => (
      <li key={`${keyPrefix}${row.waybillId}`}>
        <button
          type="button"
          className="wb-recent__row"
          tabIndex={keyPrefix ? -1 : undefined}
          onClick={() => navigate(path)}
        >
          <div className="wb-recent__main">
            <strong>{row.waybillNo || "-"}</strong>
            <em>{[row.plateNo, row.driverName].filter(Boolean).join(" · ") || "—"}</em>
          </div>
          <Tag theme={getTabulationStatusTagTheme(row.waybillStatus)} variant="light" size="small">
            {row.waybillStatusText || "-"}
          </Tag>
        </button>
      </li>
    ))
  }

  return (rows as ConsignmentRow[]).map((row) => (
    <li key={`${keyPrefix}${row.id}`}>
      <button
        type="button"
        className="wb-recent__row"
        tabIndex={keyPrefix ? -1 : undefined}
        onClick={() => navigate(path)}
      >
        <div className="wb-recent__main">
          <strong>{row.contractNo || "-"}</strong>
          <em>{row.contractName || "—"}</em>
        </div>
        <Tag theme={contractTheme(row.contractStatus)} variant="light" size="small">
          {getContractStatusLabel(row.contractStatus)}
        </Tag>
      </button>
    </li>
  ))
}

export const RecentList = memo(function RecentList({
  slot,
  recent,
}: {
  slot: RecentSlot
  recent: WorkbenchRecent
}) {
  const navigate = useNavigate()
  const { kind, title, path, emptyHint } = slot
  const rows = kind === "order" ? recent.orders : kind === "waybill" ? recent.waybills : recent.contracts
  const marquee = rows.length > 3
  const durationSec = Math.max(14, rows.length * 2.4)

  return (
    <article className="wb-panel">
      <PanelHead title={title} linkText="全部" onLink={() => navigate(path)} />
      {!rows.length ? (
        <div className="wb-empty">
          <p>{emptyHint || "暂无数据"}</p>
          <button type="button" className="wb-link" onClick={() => navigate(path)}>
            去查看
            <ChevronRightIcon />
          </button>
        </div>
      ) : (
        <div
          className={cn("wb-recent__viewport", marquee && "wb-recent__viewport--marquee")}
          style={marquee ? ({ ["--wb-recent-duration" as string]: `${durationSec}s` } as CSSProperties) : undefined}
        >
          <div className="wb-recent__track">
            <ul className="wb-recent__list">{renderRecentRows(kind, rows, path, navigate)}</ul>
            {marquee ? (
              <ul className="wb-recent__list" aria-hidden>
                {renderRecentRows(kind, rows, path, navigate, "dup-")}
              </ul>
            ) : null}
          </div>
        </div>
      )}
    </article>
  )
})
