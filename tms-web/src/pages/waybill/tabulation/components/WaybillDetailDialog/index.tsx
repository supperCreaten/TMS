import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import {
  CallIcon,
  CartIcon,
  FileIcon,
  LocationIcon,
  TimeIcon,
  UserIcon,
  VehicleIcon,
} from "tdesign-icons-react"
import { Button, Loading, MessagePlugin, Table, Tag, type TableProps, type TagProps } from "tdesign-react"
import { confirmReceiveOrder, getOrderDetail } from "@/api/order"
import { getTabulationDetail } from "@/api/tabulation"
import BasicDialog from "@/components/BasicDialog"
import type { OrderDetail, TabulationCargoItem, TabulationDetail } from "@/interface"
import { getTabulationStatusTagTheme } from "../../constants"
import "./index.css"

const RECEIVE_TAG: Record<string, { theme: "default" | "warning" | "success" | "primary"; label: string }> = {
  pending: { theme: "default", label: "未到货" },
  delivered: { theme: "warning", label: "待确认" },
  confirmed: { theme: "success", label: "已确认" },
}

export type WaybillDetailDialogProps = {
  waybillId: string | number
  /** 打开瞬间展示的运单号，避免等详情接口才出标题 */
  waybillNo?: string
  /**
   * 是否展示到货确认（仅订单列表「关联运单」进入的详情开启）
   */
  allowConfirmReceive?: boolean
  onClose: () => void
}

const STATUS_ACCENT: Record<NonNullable<TagProps["theme"]>, string> = {
  default: "var(--td-gray-color-5)",
  primary: "var(--td-brand-color)",
  warning: "var(--td-warning-color)",
  danger: "var(--td-error-color)",
  success: "var(--td-success-color)",
}

function text(value: unknown) {
  if (value == null || value === "") return "—"
  return `${value}`
}

function hasValue(value: unknown) {
  return value != null && value !== ""
}

/** 数字/字符串兼容取值：空值展示占位符，其余拼接单位 */
function valueWithUnit(value: unknown, unit: string) {
  const normalized = `${value ?? ""}`.trim() || ""
  return normalized ? `${normalized} ${unit}` : "—"
}

function joinRegion(parts?: string[]) {
  if (!parts?.length) return "—"
  const filtered = parts.map((item) => `${item ?? ""}`.trim()).filter(Boolean)
  return filtered.length ? filtered.join(" · ") : "—"
}

function Metric({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const empty = value === "—"
  return (
    <div className="wd-metric">
      <div className="wd-metric__label">{label}</div>
      <div className={`wd-metric__value${empty ? " is-empty" : ""}`} title={empty ? undefined : `${value}${unit ?? ""}`}>
        <span className="wd-metric__num">{value}</span>
        {!empty && unit ? <span className="wd-metric__unit">{unit}</span> : null}
      </div>
    </div>
  )
}

function Field({
  icon,
  label,
  value,
  multiline,
}: {
  icon: ReactNode
  label: string
  value: string
  multiline?: boolean
}) {
  const empty = value === "—"
  return (
    <div className={`wd-field${multiline ? " is-multiline" : ""}`}>
      <span className="wd-field__icon">{icon}</span>
      <div className="min-w-0 flex-1">
        <div className="wd-field__label">{label}</div>
        <div className={`wd-field__value${empty ? " is-empty" : ""}${multiline ? " is-wrap" : ""}`} title={value}>
          {value}
        </div>
      </div>
    </div>
  )
}

function Panel({
  icon,
  title,
  extra,
  children,
  className,
}: {
  icon: ReactNode
  title: string
  extra?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`wd-panel${className ? ` ${className}` : ""}`}>
      <div className="wd-panel__title">
        <span className="wd-panel__title-icon">{icon}</span>
        {title}
        {extra}
      </div>
      {children}
    </section>
  )
}

function TimelineItem({ label, value, done }: { label: string; value: string; done: boolean }) {
  const empty = value === "—"
  return (
    <div className={`wd-timeline__item${done ? " is-done" : ""}`}>
      <span className="wd-timeline__dot" />
      <div className="min-w-0 flex-1">
        <div className="wd-timeline__label">{label}</div>
        <div className={`wd-timeline__value${empty ? " is-empty" : ""}`} title={value}>
          {value}
        </div>
      </div>
    </div>
  )
}

type CargoTableRow = TabulationCargoItem & { rowKey: string; index: number }

/**
 * 运单详情弹窗（只读）。货物明细 + 关联订单装卸/路线信息。
 */
export default function WaybillDetailDialog(props: WaybillDetailDialogProps) {
  const { waybillId, waybillNo, allowConfirmReceive = false, onClose } = props
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [detail, setDetail] = useState<TabulationDetail | null>(null)
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [headerNo, setHeaderNo] = useState(waybillNo)
  const [confirming, setConfirming] = useState(false)

  const reload = useCallback(async () => {
    setLoading(true)
    setHeaderNo(waybillNo)
    try {
      const data = await getTabulationDetail(waybillId)
      setDetail(data ?? null)
      if (data?.waybillNo) setHeaderNo(data.waybillNo)
      if (data?.orderId != null) {
        try {
          const od = await getOrderDetail(data.orderId)
          setOrder(od ?? null)
        } catch {
          setOrder(null)
        }
      } else {
        setOrder(null)
      }
    } catch {
      setDetail(null)
      setOrder(null)
    } finally {
      setLoading(false)
    }
  }, [waybillId, waybillNo])

  useEffect(() => {
    let cancelled = false
    const request = async () => {
      setLoading(true)
      setHeaderNo(waybillNo)
      setOrder(null)
      try {
        const data = await getTabulationDetail(waybillId)
        if (cancelled) return
        setDetail(data ?? null)
        if (data?.waybillNo) setHeaderNo(data.waybillNo)

        if (data?.orderId != null) {
          try {
            const od = await getOrderDetail(data.orderId)
            if (!cancelled) setOrder(od ?? null)
          } catch {
            if (!cancelled) setOrder(null)
          }
        }
      } catch {
        if (!cancelled) {
          setDetail(null)
          setOrder(null)
        }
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
  const orderNo = text(detail?.orderNo ?? order?.orderNo)
  const quantity = text(detail?.cargoQuantity ?? order?.totalQuantity)
  const weight = text(detail?.cargoWeight ?? order?.totalWeight)
  const limitHours = text(detail?.transportLimitHours)
  const mileage = text(order?.estimatedMileage ?? "")
  const transport = text(order?.transportTypeText ?? order?.transportType)
  const origin = joinRegion(order?.originText)
  const destination = joinRegion(order?.destinationText)
  const waybillRemark = detail?.remark?.trim() ?? ""
  const orderRemark = order?.remark?.trim() ?? ""
  const driverRemark = order?.driverRemark?.trim() ?? ""

  const cargoRows = useMemo<CargoTableRow[]>(() => {
    const list = detail?.cargoList ?? []
    if (list.length > 0) {
      return list.map((item, index) => ({
        ...item,
        index: index + 1,
        rowKey: `${item.cargoId ?? index}`,
      }))
    }
    if (hasValue(detail?.cargoName) || hasValue(detail?.cargoQuantity) || hasValue(detail?.cargoWeight)) {
      return [
        {
          rowKey: "summary",
          index: 1,
          cargoName: detail?.cargoName,
          quantity: detail?.cargoQuantity,
          weight: detail?.cargoWeight,
        },
      ]
    }
    return []
  }, [detail?.cargoList, detail?.cargoName, detail?.cargoQuantity, detail?.cargoWeight])

  const deliveredCargoIds = useMemo<Array<string | number>>(
    () =>
      cargoRows
        .filter(
          (row): row is CargoTableRow & { cargoId: string | number } =>
            row.receiveStatus === "delivered" && row.cargoId != null && row.cargoId !== "",
        )
        .map((row) => row.cargoId),
    [cargoRows],
  )

  const handleConfirmReceive = useCallback(
    async (cargoIds?: Array<string | number>) => {
      const orderId = detail?.orderId
      if (orderId == null) {
        MessagePlugin.warning("缺少关联订单，无法确认收货")
        return
      }
      const ids = cargoIds?.length ? cargoIds : deliveredCargoIds
      if (!ids.length) {
        MessagePlugin.warning("没有待确认的货物")
        return
      }
      setConfirming(true)
      try {
        await confirmReceiveOrder({ orderId, cargoIds: ids })
        MessagePlugin.success(ids.length === 1 ? "已确认该货物收货" : "已确认本运单待确认货物")
        await reload()
      } finally {
        setConfirming(false)
      }
    },
    [detail?.orderId, deliveredCargoIds, reload],
  )

  const cargoColumns = useMemo<TableProps<CargoTableRow>["columns"]>(() => {
    const base: NonNullable<TableProps<CargoTableRow>["columns"]> = [
      {
        colKey: "index",
        title: "序号",
        width: 64,
        align: "center",
        cell: ({ row }) => row.index,
      },
      {
        colKey: "cargoName",
        title: "货物名称",
        minWidth: 140,
        ellipsis: true,
        cell: ({ row }) => text(row.cargoName),
      },
      {
        colKey: "cargoTypeText",
        title: "货物类型",
        width: 100,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => text(row.cargoTypeText ?? row.cargoType),
      },
      {
        colKey: "quantity",
        title: "数量",
        width: 80,
        align: "center",
        cell: ({ row }) => text(row.quantity),
      },
      {
        colKey: "unitText",
        title: "单位",
        width: 70,
        align: "center",
        cell: ({ row }) => text(row.unitText ?? row.unit),
      },
      {
        colKey: "weight",
        title: "重量(kg)",
        width: 95,
        align: "center",
        cell: ({ row }) => text(row.weight),
      },
    ]

    if (!allowConfirmReceive) {
      return [
        ...base,
        {
          colKey: "reqVehicleType",
          title: "需求车型",
          width: 110,
          align: "center",
          ellipsis: true,
          cell: ({ row }) => text(row.reqVehicleType),
        },
        {
          colKey: "reqVehicleLength",
          title: "需求车长",
          width: 100,
          align: "center",
          ellipsis: true,
          cell: ({ row }) => text(row.reqVehicleLength),
        },
      ]
    }

    return [
      ...base,
      {
        colKey: "receiveStatus",
        title: "到货状态",
        width: 100,
        align: "center",
        cell: ({ row }) => {
          const meta = RECEIVE_TAG[row.receiveStatus ?? "pending"] ?? RECEIVE_TAG.pending
          return (
            <Tag theme={meta.theme} variant="light" size="small">
              {row.receiveStatusText || "—"}
            </Tag>
          )
        },
      },
      {
        colKey: "deliveredTime",
        title: "送达时间",
        width: 160,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => text(row.deliveredTime),
      },
      {
        colKey: "confirmedTime",
        title: "确认时间",
        width: 160,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => text(row.confirmedTime),
      },
      {
        colKey: "action",
        title: "操作",
        width: 100,
        align: "center",
        fixed: "right",
        cell: ({ row }) =>
          row.receiveStatus === "delivered" && row.cargoId != null ? (
            <Button
              theme="primary"
              variant="text"
              size="small"
              loading={confirming}
              onClick={() => handleConfirmReceive([row.cargoId!])}
            >
              确认收货
            </Button>
          ) : (
            "—"
          ),
      },
    ]
  }, [allowConfirmReceive, confirming, handleConfirmReceive])

  const openOrder = () => {
    if (!detail?.orderId) return
    onClose()
    navigate(`/order/detail/?orderId=${detail.orderId}`)
  }

  return (
    <BasicDialog
      visible
      header="运单详情"
      width={1120}
      footer={
        <div className="flex items-center justify-end gap-2">
          {allowConfirmReceive && deliveredCargoIds.length > 0 && (
            <Button theme="primary" loading={confirming} onClick={() => handleConfirmReceive()}>
              确认本单收货（{deliveredCargoIds.length}）
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            关闭
          </Button>
        </div>
      }
      onClose={onClose}
    >
      {loading ? (
        <div className="wd-detail__state">
          <Loading text="正在加载中..." />
        </div>
      ) : (
        <div className="wd-detail" style={{ ["--wd-accent" as string]: accent }}>
          <header className="wd-hero">
            <div className="wd-hero__top">
              <div className="wd-hero__identity">
                <span className="wd-hero__badge">
                  <VehicleIcon size={20} />
                </span>
                <div className="min-w-0">
                  <div className="wd-hero__no" title={displayNo}>
                    {displayNo}
                  </div>
                  <div className="wd-hero__order">
                    <FileIcon size={13} />
                    <span>关联订单</span>
                    {detail?.orderId && orderNo !== "—" ? (
                      <button type="button" className="wd-hero__order-link" onClick={openOrder}>
                        {orderNo}
                      </button>
                    ) : (
                      <span className="wd-hero__order-muted">{orderNo}</span>
                    )}
                    {order?.orderStatusText || order?.orderStatus ? (
                      <span className="wd-hero__order-status">
                        {order?.orderStatusText ?? order?.orderStatus}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <Tag theme={theme} variant="light">
                {detail?.waybillStatusText || "—"}
              </Tag>
            </div>

            <div className="wd-route">
              <div className="wd-route__point">
                <span className="wd-route__tag is-origin">装</span>
                <div className="min-w-0">
                  <div className="wd-route__city" title={origin}>
                    {origin}
                  </div>
                  <div className="wd-route__addr" title={text(order?.senderAddress)}>
                    {text(order?.senderAddress)}
                  </div>
                </div>
              </div>
              <div className="wd-route__mid">
                <span className="wd-route__arrow">→</span>
                <span className="wd-route__mileage">
                  {mileage === "—" ? "预计里程 —" : `${mileage} km`}
                </span>
              </div>
              <div className="wd-route__point">
                <span className="wd-route__tag is-dest">卸</span>
                <div className="min-w-0">
                  <div className="wd-route__city" title={destination}>
                    {destination}
                  </div>
                  <div className="wd-route__addr" title={text(order?.receiverAddress)}>
                    {text(order?.receiverAddress)}
                  </div>
                </div>
              </div>
            </div>

            <div className="wd-hero__metrics">
              <Metric label="货物件数" value={cargoRows.length ? `${cargoRows.length}` : "—"} unit="种" />
              <Metric label="货物数量" value={quantity} />
              <Metric label="货物重量" value={weight} unit="kg" />
              <Metric label="运输时限" value={limitHours} unit="小时" />
              <Metric label="运输类型" value={transport} />
              <Metric label="预计里程" value={mileage} unit="km" />
            </div>
          </header>

          <div className="wd-detail__row">
            <Panel icon={<LocationIcon size={14} />} title="发货信息">
              <div className="wd-fields wd-fields--2">
                <Field icon={<UserIcon size={16} />} label="发货人" value={text(order?.senderName)} />
                <Field icon={<CallIcon size={16} />} label="发货电话" value={text(order?.senderPhone)} />
                <Field
                  icon={<LocationIcon size={16} />}
                  label="装货地址"
                  value={text(order?.senderAddress)}
                  multiline
                />
                <Field icon={<TimeIcon size={16} />} label="要求装货" value={text(order?.loadTime)} />
              </div>
            </Panel>

            <Panel icon={<LocationIcon size={14} />} title="收货信息">
              <div className="wd-fields wd-fields--2">
                <Field icon={<UserIcon size={16} />} label="收货人" value={text(order?.receiverName)} />
                <Field icon={<CallIcon size={16} />} label="收货电话" value={text(order?.receiverPhone)} />
                <Field
                  icon={<LocationIcon size={16} />}
                  label="卸货地址"
                  value={text(order?.receiverAddress)}
                  multiline
                />
                <Field icon={<TimeIcon size={16} />} label="期望送达" value={text(order?.expectArriveTime)} />
              </div>
            </Panel>
          </div>

          <Panel
            icon={<CartIcon size={14} />}
            title="货物明细"
            extra={<span className="wd-panel__count">{cargoRows.length} 条</span>}
          >
            {cargoRows.length === 0 ? (
              <div className="wd-cargo-empty">暂无货物明细</div>
            ) : (
              <Table
                rowKey="rowKey"
                data={cargoRows}
                columns={cargoColumns}
                size="small"
                bordered
                hover
                maxHeight={cargoRows.length > 8 ? 360 : undefined}
                className="wd-cargo-table"
              />
            )}
          </Panel>

          <div className="wd-detail__row wd-detail__row--3">
            <Panel icon={<VehicleIcon size={14} />} title="运力信息">
              <div className="wd-fields wd-fields--stack">
                <Field icon={<UserIcon size={16} />} label="司机" value={text(detail?.driverName)} />
                <Field icon={<CallIcon size={16} />} label="司机电话" value={text(detail?.driverPhone)} />
                <Field icon={<VehicleIcon size={16} />} label="车牌号" value={text(detail?.plateNo)} />
                <Field icon={<UserIcon size={16} />} label="创建人" value={text(detail?.createBy)} />
              </div>
            </Panel>

            <Panel icon={<FileIcon size={14} />} title="订单摘要">
              <div className="wd-fields wd-fields--stack">
                <Field icon={<UserIcon size={16} />} label="客户" value={text(order?.customerName)} />
                <Field icon={<VehicleIcon size={16} />} label="承运商" value={text(order?.carrierName)} />
                <Field
                  icon={<FileIcon size={16} />}
                  label="客户报价"
                  value={valueWithUnit(order?.customerQuote, "元")}
                />
                <Field
                  icon={<FileIcon size={16} />}
                  label="司机报价"
                  value={valueWithUnit(order?.grabQuote, "元/趟")}
                />
              </div>
            </Panel>

            <Panel icon={<TimeIcon size={14} />} title="运输节点">
              <div className="wd-timeline">
                <TimelineItem
                  label="创建时间"
                  value={text(detail?.createTime)}
                  done={hasValue(detail?.createTime)}
                />
                <TimelineItem
                  label="要求装货"
                  value={text(order?.loadTime)}
                  done={hasValue(order?.loadTime)}
                />
                <TimelineItem
                  label="实际发货"
                  value={text(detail?.actualShipTime)}
                  done={hasValue(detail?.actualShipTime)}
                />
                <TimelineItem
                  label="期望送达"
                  value={text(order?.expectArriveTime)}
                  done={hasValue(order?.expectArriveTime)}
                />
                <TimelineItem
                  label="实际收货"
                  value={text(detail?.actualReceiveTime)}
                  done={hasValue(detail?.actualReceiveTime)}
                />
              </div>
            </Panel>
          </div>

          {(waybillRemark || orderRemark || driverRemark) && (
            <div className="wd-detail__row wd-detail__row--remarks">
              {waybillRemark ? (
                <Panel icon={<FileIcon size={14} />} title="运单备注">
                  <div className="wd-remark">{waybillRemark}</div>
                </Panel>
              ) : null}
              {orderRemark ? (
                <Panel icon={<FileIcon size={14} />} title="订单备注">
                  <div className="wd-remark">{orderRemark}</div>
                </Panel>
              ) : null}
              {driverRemark ? (
                <Panel icon={<FileIcon size={14} />} title="给司机备注">
                  <div className="wd-remark">{driverRemark}</div>
                </Panel>
              ) : null}
            </div>
          )}
        </div>
      )}
    </BasicDialog>
  )
}
