import { useCallback, useEffect, useState, type ReactNode } from "react"
import { CallIcon, CartIcon, TimeIcon, UserIcon, VehicleIcon } from "tdesign-icons-react"
import { Button, Loading, MessagePlugin, Tag, type TagProps } from "tdesign-react"
import BasicDialog from "@/components/BasicDialog"
import { confirmReceiveOrder } from "@/api/order"
import { tabulationPageQuery } from "@/api/tabulation"
import type { TabulationCargoItem, TabulationRow } from "@/interface"
import { getTabulationStatusTagTheme } from "@/pages/waybill/tabulation/constants"
import WaybillDetailDialog from "@/pages/waybill/tabulation/components/WaybillDetailDialog"
import "./index.css"

type RelatedWaybillsDialogProps = {
  orderId: string | number
  orderNo?: string
  onClose: () => void
}

type DetailTarget = {
  waybillId: string | number
  waybillNo?: string
}

const STATUS_ACCENT: Record<NonNullable<TagProps["theme"]>, string> = {
  default: "var(--td-gray-color-4)",
  primary: "var(--td-brand-color)",
  warning: "var(--td-warning-color)",
  danger: "var(--td-error-color)",
  success: "var(--td-success-color)",
}

const RECEIVE_TAG: Record<string, { theme: "default" | "warning" | "success" | "primary"; label: string }> = {
  pending: { theme: "default", label: "未到货" },
  delivered: { theme: "warning", label: "待确认" },
  confirmed: { theme: "success", label: "已确认" },
}

function text(value: TabulationRow[keyof TabulationRow]) {
  if (value == null || value === "") return "—"
  return `${value}`
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <div className="related-waybill-section__title">{children}</div>
}

function MetaItem({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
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

function Metric({ label, value, extra }: { label: string; value: string; extra: ReactNode }) {
  return (
    <div className="related-waybill-metric">
      <div className="related-waybill-metric__top">
        <span className="related-waybill-metric__label">{label}</span>
        {extra}
      </div>
      <div className="related-waybill-metric__value">{value}</div>
    </div>
  )
}

function TimelineItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="related-waybill-timeline__item">
      <span className="related-waybill-timeline__dot" />
      <div className="related-waybill-timeline__content">
        <div className="related-waybill-timeline__label">
          <TimeIcon size={14} />
          {label}
        </div>
        <div className={`related-waybill-timeline__value${value === "—" ? " is-empty" : ""}`}>{value}</div>
      </div>
    </div>
  )
}

function summarizeReceive(cargos: TabulationCargoItem[] | undefined, waybillStatus?: string) {
  const list = cargos ?? []
  const allIds = list.filter((c) => c.cargoId != null).map((c) => c.cargoId!)
  if (list.length === 0) {
    return {
      summary: "pending" as const,
      confirmIds: [] as Array<string | number>,
      canConfirm: false,
      label: "未到货",
    }
  }
  let pending = 0
  let delivered = 0
  let confirmed = 0
  const deliveredIds: Array<string | number> = []
  for (const cargo of list) {
    const status = cargo.receiveStatus ?? "pending"
    if (status === "confirmed") confirmed += 1
    else if (status === "delivered") {
      delivered += 1
      if (cargo.cargoId != null) deliveredIds.push(cargo.cargoId)
    } else pending += 1
  }

  // 待客户确认 / 已签收 但货物尚未刷成 delivered 时，仍允许客户确认本运单货物
  const awaitCustomer =
    waybillStatus === "pending_confirm" || waybillStatus === "signed"
  const confirmIds =
    deliveredIds.length > 0
      ? deliveredIds
      : awaitCustomer
        ? allIds.filter((id) => {
            const cargo = list.find((c) => `${c.cargoId}` === `${id}`)
            return (cargo?.receiveStatus ?? "pending") !== "confirmed"
          })
        : []
  const canConfirm = confirmIds.length > 0

  if (delivered > 0) {
    return { summary: "delivered" as const, confirmIds, canConfirm, label: `待确认 ${delivered}` }
  }
  if (pending === 0 && confirmed > 0) {
    return { summary: "confirmed" as const, confirmIds, canConfirm, label: "已确认" }
  }
  if (awaitCustomer && pending > 0) {
    return { summary: "delivered" as const, confirmIds, canConfirm, label: `待确认 ${pending}` }
  }
  if (confirmed > 0) {
    return { summary: "pending" as const, confirmIds, canConfirm, label: `部分确认 ${confirmed}/${list.length}` }
  }
  return { summary: "pending" as const, confirmIds, canConfirm, label: "未到货" }
}

function WaybillCard({
  row,
  confirming,
  onOpenDetail,
  onConfirmReceive,
}: {
  row: TabulationRow
  confirming: boolean
  onOpenDetail: (target: DetailTarget) => void
  onConfirmReceive: (row: TabulationRow, cargoIds: Array<string | number>) => void
}) {
  const theme = getTabulationStatusTagTheme(row.waybillStatus)
  const accent = STATUS_ACCENT[theme ?? "default"]
  const waybillNo = text(row.waybillNo)
  const receive = summarizeReceive(row.cargoList, row.waybillStatus)
  const receiveMeta = RECEIVE_TAG[receive.summary] ?? RECEIVE_TAG.pending

  return (
    <li className="related-waybill-card" style={{ ["--waybill-accent" as string]: accent }}>
      <div className="related-waybill-card__head">
        <div className="related-waybill-card__identity">
          <span className="related-waybill-card__badge">
            <VehicleIcon size={16} />
          </span>
          <div className="min-w-0">
            <button
              type="button"
              className="related-waybill-card__no related-waybill-card__no--link"
              title={waybillNo}
              onClick={() => onOpenDetail({ waybillId: row.waybillId, waybillNo: row.waybillNo })}
            >
              {waybillNo}
            </button>
            <div className="related-waybill-card__sub">运单摘要</div>
          </div>
        </div>
        <Tag theme={theme} variant="light" size="small">
          {row.waybillStatusText || "—"}
        </Tag>
      </div>

      <div className="related-waybill-card__metrics">
        <Metric label="数量" value={text(row.cargoQuantity)} extra={<CartIcon size={14} />} />
        <Metric
          label="重量"
          value={text(row.cargoWeight)}
          extra={<span className="related-waybill-metric__unit">kg</span>}
        />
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
          <TimelineItem label="实际发货" value={text(row.actualShipTime)} />
          <TimelineItem label="实际收货" value={text(row.actualReceiveTime)} />
        </div>
      </div>

      <div className="related-waybill-card__receive">
        <div className="related-waybill-card__receive-main">
          <SectionTitle>客户确认收货</SectionTitle>
          <div className="related-waybill-card__receive-row">
            <Tag theme={receiveMeta.theme} variant="light" size="small">
              {receive.label}
            </Tag>
            {!receive.canConfirm && receive.summary !== "confirmed" && (
              <span className="related-waybill-card__receive-hint">司机确认送达后可操作</span>
            )}
            {receive.summary === "confirmed" && (
              <span className="related-waybill-card__receive-hint">本运单货物已确认</span>
            )}
          </div>
        </div>
        <Button
          theme="primary"
          size="medium"
          loading={confirming}
          disabled={!receive.canConfirm}
          onClick={() => onConfirmReceive(row, receive.confirmIds)}
        >
          客户确认收货
        </Button>
      </div>
    </li>
  )
}

/**
 * 订单关联运单弹窗：按 orderId 拉取运单，以卡片摘要展示；在此确认收货。
 */
export default function RelatedWaybillsDialog(props: RelatedWaybillsDialogProps) {
  const { orderId, orderNo, onClose } = props
  const [loading, setLoading] = useState(true)
  const [rows, setRows] = useState<TabulationRow[]>([])
  const [detailTarget, setDetailTarget] = useState<DetailTarget | null>(null)
  const [confirmingId, setConfirmingId] = useState<string | number | null>(null)

  const loadRows = useCallback(async () => {
    setLoading(true)
    try {
      const data = await tabulationPageQuery<TabulationRow>({ orderId, pageNum: 1, pageSize: 100 })
      setRows(data?.rows ?? [])
    } catch {
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [orderId])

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

  const handleConfirmReceive = useCallback(
    async (row: TabulationRow, cargoIds: Array<string | number>) => {
      if (row.orderId == null) {
        MessagePlugin.warning("缺少关联订单，无法确认收货")
        return
      }
      if (!cargoIds.length) {
        MessagePlugin.warning("司机尚未确认送达，暂不可确认收货")
        return
      }
      setConfirmingId(row.waybillId)
      try {
        await confirmReceiveOrder({ orderId: row.orderId, cargoIds })
        MessagePlugin.success("已确认收货")
        await loadRows()
      } finally {
        setConfirmingId(null)
      }
    },
    [loadRows],
  )

  const countSuffix = loading ? "" : `（${rows.length}）`
  const header = orderNo ? `关联运单 · ${orderNo}${countSuffix}` : `关联运单${countSuffix}`

  return (
    <>
      <BasicDialog visible header={header} width={620} footer={false} onClose={onClose}>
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
                <WaybillCard
                  key={`${row.waybillId}`}
                  row={row}
                  confirming={confirmingId === row.waybillId}
                  onOpenDetail={setDetailTarget}
                  onConfirmReceive={handleConfirmReceive}
                />
              ))}
            </ul>
          )}
        </div>
      </BasicDialog>
      {detailTarget != null && (
        <WaybillDetailDialog
          waybillId={detailTarget.waybillId}
          waybillNo={detailTarget.waybillNo}
          onClose={() => setDetailTarget(null)}
        />
      )}
    </>
  )
}
