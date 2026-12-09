import { useEffect, useState, type ReactNode } from "react"
import { CallIcon, CartIcon, TimeIcon, UserIcon, VehicleIcon } from "tdesign-icons-react"
import { Loading, Tag, type TagProps } from "tdesign-react"
import BasicDialog from "@/components/BasicDialog"
import { tabulationPageQuery } from "@/api/tabulation"
import type { TabulationRow } from "@/interface"
import { getTabulationStatusTagTheme } from "@/pages/waybill/tabulation/constants"
import "./index.css"

type RelatedWaybillsDialogProps = {
  orderId: string | number
  orderNo?: string
  onClose: () => void
}

const STATUS_ACCENT: Record<NonNullable<TagProps["theme"]>, string> = {
  default: "var(--td-gray-color-4)",
  primary: "var(--td-brand-color)",
  warning: "var(--td-warning-color)",
  danger: "var(--td-error-color)",
  success: "var(--td-success-color)",
}

function text(value: TabulationRow[keyof TabulationRow]) {
  if (value == null || value === "") return "—"
  return String(value)
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <div className="related-waybill-section__title">{children}</div>
}

function MetaItem(props: { icon: ReactNode; label: string; value: string }) {
  const { icon, label, value } = props
  return (
    <div className="related-waybill-meta">
      <span className="related-waybill-meta__icon">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="related-waybill-meta__label">{label}</div>
        <div className="related-waybill-meta__value" title={value}>
          {value}
        </div>
      </div>
    </div>
  )
}

function WaybillCard({ row }: { row: TabulationRow }) {
  const theme = getTabulationStatusTagTheme(row.waybillStatus)
  const accent = STATUS_ACCENT[theme ?? "default"]
  const shipText = text(row.actualShipTime)
  const receiveText = text(row.actualReceiveTime)

  return (
    <li className="related-waybill-card" style={{ ["--waybill-accent" as string]: accent }}>
      <div className="related-waybill-card__head">
        <div className="related-waybill-card__identity">
          <span className="related-waybill-card__badge">
            <VehicleIcon size={16} />
          </span>
          <div className="min-w-0">
            <div className="related-waybill-card__no" title={text(row.waybillNo)}>
              {text(row.waybillNo)}
            </div>
            <div className="related-waybill-card__sub">运单摘要</div>
          </div>
        </div>
        <Tag theme={theme} variant="light" size="small">
          {row.waybillStatusText ?? row.waybillStatus ?? "—"}
        </Tag>
      </div>

      <div className="related-waybill-card__metrics">
        <div className="related-waybill-metric">
          <div className="related-waybill-metric__top">
            <span className="related-waybill-metric__label">数量</span>
            <CartIcon size={14} />
          </div>
          <div className="related-waybill-metric__value">{text(row.cargoQuantity)}</div>
        </div>
        <div className="related-waybill-metric">
          <div className="related-waybill-metric__top">
            <span className="related-waybill-metric__label">重量</span>
            <span className="related-waybill-metric__unit">kg</span>
          </div>
          <div className="related-waybill-metric__value">{text(row.cargoWeight)}</div>
        </div>
      </div>

      <div className="related-waybill-card__section">
        <SectionTitle>运力信息</SectionTitle>
        <div className="related-waybill-card__grid">
          <MetaItem icon={<VehicleIcon size={16} />} label="车牌" value={text(row.plateNo)} />
          <MetaItem icon={<UserIcon size={16} />} label="司机" value={text(row.driverName)} />
          <MetaItem icon={<CallIcon size={16} />} label="电话" value={text(row.driverPhone)} />
          <MetaItem icon={<CartIcon size={16} />} label="货物" value={text(row.cargoName)} />
        </div>
      </div>

      <div className="related-waybill-card__timeline">
        <SectionTitle>运输节点</SectionTitle>
        <div className="related-waybill-timeline">
          <div className="related-waybill-timeline__item">
            <span className="related-waybill-timeline__dot" />
            <div className="related-waybill-timeline__content">
              <div className="related-waybill-timeline__label">
                <TimeIcon size={14} />
                实际发货
              </div>
              <div className={`related-waybill-timeline__value${shipText === "—" ? " is-empty" : ""}`}>
                {shipText}
              </div>
            </div>
          </div>
          <div className="related-waybill-timeline__item">
            <span className="related-waybill-timeline__dot" />
            <div className="related-waybill-timeline__content">
              <div className="related-waybill-timeline__label">
                <TimeIcon size={14} />
                实际收货
              </div>
              <div className={`related-waybill-timeline__value${receiveText === "—" ? " is-empty" : ""}`}>
                {receiveText}
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  )
}

/**
 * 订单关联运单弹窗：按 orderId 拉取运单，以卡片摘要展示。
 */
export default function RelatedWaybillsDialog(props: RelatedWaybillsDialogProps) {
  const { orderId, orderNo, onClose } = props
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<TabulationRow[]>([])

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    void tabulationPageQuery<TabulationRow>({ orderId, pageNum: 1, pageSize: 100 })
      .then((data) => {
        if (!cancelled) setRows(data?.rows ?? [])
      })
      .catch(() => {
        if (!cancelled) setRows([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [orderId])

  const header = orderNo
    ? `关联运单 · ${orderNo}${loading ? "" : `（${rows.length}）`}`
    : `关联运单${loading ? "" : `（${rows.length}）`}`

  return (
    <BasicDialog visible header={header} width={620} footer={false} destroyOnClose onClose={onClose}>
      <div className="related-waybill-dialog__body">
        {loading ? (
          <div className="related-waybill-dialog__state">
            <Loading text="加载中..." />
          </div>
        ) : rows.length === 0 ? (
          <div className="related-waybill-dialog__state related-waybill-dialog__state--empty">暂无关联运单</div>
        ) : (
          <ul className="related-waybill-dialog__list">
            {rows.map((row) => (
              <WaybillCard key={String(row.waybillId)} row={row} />
            ))}
          </ul>
        )}
      </div>
    </BasicDialog>
  )
}
