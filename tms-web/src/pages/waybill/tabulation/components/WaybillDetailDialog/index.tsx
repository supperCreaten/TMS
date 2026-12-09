import { useEffect, useState, type ReactNode } from "react"
import {
  CallIcon,
  CartIcon,
  FileIcon,
  TimeIcon,
  UserIcon,
  VehicleIcon,
} from "tdesign-icons-react"
import { Button, Loading, Tag, type TagProps } from "tdesign-react"
import { getTabulationDetail } from "@/api/tabulation"
import BasicDialog from "@/components/BasicDialog"
import type { TabulationDetail } from "@/interface"
import { getTabulationStatusTagTheme } from "../../constants"
import "./index.css"

export type WaybillDetailDialogProps = {
  waybillId: string | number
  /** 打开瞬间展示的运单号，避免等详情接口才出标题 */
  waybillNo?: string
  onClose: () => void
}

const STATUS_ACCENT: Record<NonNullable<TagProps["theme"]>, string> = {
  default: "var(--td-gray-color-4)",
  primary: "var(--td-brand-color)",
  warning: "var(--td-warning-color)",
  danger: "var(--td-error-color)",
  success: "var(--td-success-color)",
}

function text(value: unknown) {
  if (value == null || value === "") return "—"
  return String(value)
}

function Metric({ label, value, extra }: { label: string; value: string; extra: ReactNode }) {
  return (
    <div className="waybill-detail-metric">
      <div className="waybill-detail-metric__top">
        <span className="waybill-detail-metric__label">{label}</span>
        {extra}
      </div>
      <div className="waybill-detail-metric__value" title={value}>
        {value}
      </div>
    </div>
  )
}

function Field({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  const empty = value === "—"
  return (
    <div className="waybill-detail-field">
      <span className="waybill-detail-field__icon">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="waybill-detail-field__label">{label}</div>
        <div className={`waybill-detail-field__value${empty ? " is-empty" : ""}`} title={value}>
          {value}
        </div>
      </div>
    </div>
  )
}

function PanelTitle({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <div className="waybill-detail-panel__title">
      {icon != null && <span className="waybill-detail-panel__title-icon">{icon}</span>}
      {children}
    </div>
  )
}

function TimelineItem({ label, value }: { label: string; value: string }) {
  const empty = value === "—"
  return (
    <div className="waybill-detail-timeline__item">
      <span className={`waybill-detail-timeline__dot${empty ? "" : " is-done"}`} />
      <div className="min-w-0 flex-1">
        <div className="waybill-detail-timeline__label">
          <TimeIcon size={14} />
          {label}
        </div>
        <div className={`waybill-detail-timeline__value${empty ? " is-empty" : ""}`} title={value}>
          {value}
        </div>
      </div>
    </div>
  )
}

/**
 * 运单详情弹窗（只读）。父级按需挂载；关闭/切换 id 时取消未完成请求。
 */
export default function WaybillDetailDialog(props: WaybillDetailDialogProps) {
  const { waybillId, waybillNo, onClose } = props
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<TabulationDetail | null>(null)
  const [headerNo, setHeaderNo] = useState(waybillNo)

  useEffect(() => {
    let cancelled = false
    const request = async () => {
      setLoading(true)
      setHeaderNo(waybillNo)
      try {
        const data = await getTabulationDetail(waybillId)
        if (cancelled) return
        setDetail(data ?? null)
        if (data?.waybillNo) setHeaderNo(data.waybillNo)
      } catch {
        if (!cancelled) setDetail(null)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    if (waybillId) void request()
    return () => {
      cancelled = true
    }
  }, [waybillId, waybillNo])

  const theme = getTabulationStatusTagTheme(detail?.waybillStatus)
  const accent = STATUS_ACCENT[theme ?? "default"]
  const displayNo = text(detail?.waybillNo ?? headerNo)
  const quantity = text(detail?.cargoQuantity)
  const weight = text(detail?.cargoWeight)
  const limitHours = text(detail?.transportLimitHours)
  const remark = text(detail?.remark)
  const cargoName = text(detail?.cargoName)

  return (
    <BasicDialog
      visible
      header="运单详情"
      width={960}
      footer={
        <Button variant="outline" onClick={onClose}>
          关闭
        </Button>
      }
      onClose={onClose}
    >
      {loading ? (
        <div className="waybill-detail__state">
          <Loading text="正在加载中..." />
        </div>
      ) : (
        <div className="waybill-detail" style={{ ["--waybill-accent" as string]: accent }}>
          <section className="waybill-detail__hero">
            <div className="waybill-detail__hero-top">
              <div className="waybill-detail__identity">
                <span className="waybill-detail__badge">
                  <VehicleIcon size={20} />
                </span>
                <div className="min-w-0">
                  <div className="waybill-detail__no" title={displayNo}>
                    {displayNo}
                  </div>
                  <div className="waybill-detail__sub">运单全量信息</div>
                </div>
              </div>
              <Tag theme={theme} variant="light">
                {detail?.waybillStatusText ?? detail?.waybillStatus ?? "—"}
              </Tag>
            </div>

            <div className="waybill-detail__order">
              <FileIcon size={14} />
              关联订单
              <strong title={text(detail?.orderNo)}>{text(detail?.orderNo)}</strong>
            </div>

            <div className="waybill-detail__metrics">
              <Metric label="货物数量" value={quantity} extra={<CartIcon size={14} />} />
              <Metric
                label="货物重量"
                value={weight}
                extra={<span className="waybill-detail-metric__unit">kg</span>}
              />
              <Metric
                label="运输时限"
                value={limitHours}
                extra={<span className="waybill-detail-metric__unit">小时</span>}
              />
            </div>
          </section>

          <div className="waybill-detail__grid">
            <section className="waybill-detail-panel">
              <PanelTitle icon={<UserIcon size={14} />}>基础信息</PanelTitle>
              <div className="waybill-detail-fields">
                <Field icon={<UserIcon size={16} />} label="创建人" value={text(detail?.createBy)} />
                <Field icon={<TimeIcon size={16} />} label="创建时间" value={text(detail?.createTime)} />
                <Field icon={<FileIcon size={16} />} label="运单号" value={displayNo} />
                <Field icon={<FileIcon size={16} />} label="订单号" value={text(detail?.orderNo)} />
              </div>
            </section>

            <section className="waybill-detail-panel">
              <PanelTitle icon={<CartIcon size={14} />}>货物信息</PanelTitle>
              <div className="waybill-detail-cargo">
                <div className="waybill-detail-cargo__name">
                  <div className="waybill-detail-cargo__name-label">货物名称</div>
                  <div className={`waybill-detail-cargo__name-value${cargoName === "—" ? " is-empty" : ""}`}>
                    {cargoName}
                  </div>
                </div>
                <div className="waybill-detail-fields">
                  <Field icon={<CartIcon size={16} />} label="数量" value={quantity} />
                  <Field
                    icon={<span className="text-xs font-semibold">kg</span>}
                    label="重量"
                    value={weight === "—" ? "—" : `${weight} kg`}
                  />
                </div>
              </div>
            </section>

            <section className="waybill-detail-panel">
              <PanelTitle icon={<VehicleIcon size={14} />}>运力信息</PanelTitle>
              <div className="waybill-detail-fields waybill-detail-fields--single">
                <Field icon={<UserIcon size={16} />} label="司机" value={text(detail?.driverName)} />
                <Field icon={<CallIcon size={16} />} label="司机电话" value={text(detail?.driverPhone)} />
                <Field icon={<VehicleIcon size={16} />} label="车牌号" value={text(detail?.plateNo)} />
              </div>
            </section>

            <section className="waybill-detail-panel">
              <PanelTitle icon={<TimeIcon size={14} />}>运输节点</PanelTitle>
              <div className="waybill-detail-timeline">
                <TimelineItem label="实际发货" value={text(detail?.actualShipTime)} />
                <TimelineItem label="实际收货" value={text(detail?.actualReceiveTime)} />
              </div>
            </section>

            <section className="waybill-detail-panel waybill-detail-panel--full">
              <PanelTitle icon={<FileIcon size={14} />}>备注</PanelTitle>
              <div className={`waybill-detail-remark${remark === "—" ? " is-empty" : ""}`}>{remark}</div>
            </section>
          </div>
        </div>
      )}
    </BasicDialog>
  )
}
