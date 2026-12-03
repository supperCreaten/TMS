import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Button,
  DatePicker,
  Form,
  InputNumber,
  Loading,
  MessagePlugin,
  Radio,
  Tag,
  Textarea,
  type FormRules,
  type TableProps,
} from "tdesign-react"
import api from "@/api"
import BasicDialog from "@/components/BasicDialog"
import BasicTable, { type BasicTableRef } from "@/components/BasicTable"
import EditableSelectCell from "@/components/EditableSelectCell"
import type { OrderCargoItem, OrderDetail } from "@/interface"
import { getOrderStatusTagTheme } from "@/pages/order/constants"
import {
  DISPATCH_SETTLE_OPTIONS,
  DISPATCH_VEHICLE_LENGTH_OPTIONS,
  DISPATCH_VEHICLE_TYPE_OPTIONS,
  formatRegionText,
  maskPhone,
  SCHEDULING_METHOD,
  type DispatchCargoRow,
  type SchedulingMethod,
} from "../constants"
import { requestActiveDrivers, toDriverSelectOptions } from "../driverRequest"
import DriverAssignCell, { DriverOptionsContext, type DriverSelectOption } from "./DriverAssignCell"
import "./index.css"

type DispatchSecondProps = {
  visible: boolean
  orderId?: string | number
  schedulingMethod: SchedulingMethod | string
  title: string
  onCancel: () => void
  onBack: () => void
  onSuccess: () => void
}

type GrabFormValues = {
  loadTime?: string
  quoteAmount?: number
  settleType?: string
  driverRemark?: string
}

const DATE_PICKER_STYLE = { width: 280 }
const INPUT_NUMBER_STYLE = { width: 280 }
const TABLE_PROPS = { size: "small" as const, maxHeight: 220 }
const EMPTY_DRIVER_OPTIONS: DriverSelectOption[] = []

function toDispatchCargoRow(item: OrderCargoItem, index: number): DispatchCargoRow {
  return {
    id: String(item.cargoId ?? item.id ?? `cargo-${index}`),
    cargoId: item.cargoId != null ? String(item.cargoId) : undefined,
    cargoName: item.cargoName || "-",
    quantity: item.quantity != null ? String(item.quantity) : "-",
    weight: item.weight != null ? String(item.weight) : "-",
    unitText: item.unitText || item.unit || "-",
    vehicleType: "不限",
    vehicleLength: "不限",
  }
}

const SummaryItem = memo(function SummaryItem(props: { label: string; value?: string | number | null }) {
  const { label, value } = props
  return (
    <div className="dispatch-second__item">
      <span className="dispatch-second__label">{label}：</span>
      <span className="dispatch-second__value">{value == null || value === "" ? "-" : value}</span>
    </div>
  )
})

export default function DispatchSecond(props: DispatchSecondProps) {
  const { visible, orderId, schedulingMethod, title, onCancel, onBack, onSuccess } = props
  const isAssign = schedulingMethod === SCHEDULING_METHOD.assign
  const tableRef = useRef<BasicTableRef<DispatchCargoRow>>(null)
  const pendingCargoRef = useRef<DispatchCargoRow[]>([])
  const orderRequestIdRef = useRef(0)
  const driverRequestIdRef = useRef(0)
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [detail, setDetail] = useState<OrderDetail | null>(null)
  const [driverOptions, setDriverOptions] = useState<DriverSelectOption[]>(EMPTY_DRIVER_OPTIONS)

  // 拉取订单详情（竞态取消 + 关闭时清理）
  useEffect(() => {
    if (!visible) {
      setDetail(null)
      pendingCargoRef.current = []
      setDriverOptions(EMPTY_DRIVER_OPTIONS)
      return
    }
    if (!orderId) {
      MessagePlugin.warning("缺少订单信息")
      return
    }

    const requestId = ++orderRequestIdRef.current
    let cancelled = false
    setLoading(true)

    void api
      .getOrderDetail(orderId)
      .then((res) => {
        if (cancelled || requestId !== orderRequestIdRef.current) return
        setDetail(res ?? null)
        const cargoList = Array.isArray(res?.cargoList) ? res.cargoList : []
        pendingCargoRef.current = cargoList.map((item, index) => toDispatchCargoRow(item, index))
        form.reset()
        form.setFieldsValue({
          loadTime: undefined,
          quoteAmount: undefined,
          settleType: "arrival",
          driverRemark: "",
        })
      })
      .finally(() => {
        if (cancelled || requestId !== orderRequestIdRef.current) return
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [visible, orderId, form])

  // loading 结束后写入表格，避免 ref 未就绪；不依赖 detail，防止多余 setTableData
  useEffect(() => {
    if (!visible || loading) return
    tableRef.current?.setTableData(pendingCargoRef.current)
  }, [visible, loading])

  // 指派模式：弹窗级一次加载司机，多行共享 options
  useEffect(() => {
    if (!visible || !isAssign) {
      setDriverOptions(EMPTY_DRIVER_OPTIONS)
      return
    }
    const requestId = ++driverRequestIdRef.current
    let cancelled = false
    void requestActiveDrivers().then((data) => {
      if (cancelled || requestId !== driverRequestIdRef.current) return
      setDriverOptions(toDriverSelectOptions(data?.rows))
    })
    return () => {
      cancelled = true
    }
  }, [visible, isAssign])

  const commitCargoPatch = useCallback((rowId: string | number, patch: Record<string, string>) => {
    tableRef.current?.updateRowByKey(rowId, patch as Partial<DispatchCargoRow>)
  }, [])

  const commitDriverPatch = useCallback((rowId: string | number, patch: Partial<DispatchCargoRow>) => {
    tableRef.current?.updateRowByKey(rowId, patch)
  }, [])

  const columns = useMemo<TableProps<DispatchCargoRow>["columns"]>(() => {
    const base: TableProps<DispatchCargoRow>["columns"] = [
      { title: "货物名称", colKey: "cargoName", width: 140, ellipsis: true },
      { title: "件数", colKey: "quantity", width: 80, align: "center" },
      { title: "重量(kg)", colKey: "weight", width: 100, align: "center" },
      { title: "单位", colKey: "unitText", width: 80, align: "center" },
      {
        title: "车辆类型",
        colKey: "vehicleType",
        width: 140,
        cell: ({ row }) => (
          <EditableSelectCell
            rowId={row.id}
            field="vehicleType"
            value={row.vehicleType}
            options={DISPATCH_VEHICLE_TYPE_OPTIONS}
            placeholder="请选择"
            onCommit={commitCargoPatch}
          />
        ),
      },
      {
        title: "车长",
        colKey: "vehicleLength",
        width: 120,
        cell: ({ row }) => (
          <EditableSelectCell
            rowId={row.id}
            field="vehicleLength"
            value={row.vehicleLength}
            options={DISPATCH_VEHICLE_LENGTH_OPTIONS}
            placeholder="请选择"
            onCommit={commitCargoPatch}
          />
        ),
      },
    ]

    if (!isAssign) return base

    return [
      ...base,
      {
        title: "指派司机",
        colKey: "driverId",
        width: 220,
        cell: ({ row }) => (
          <DriverAssignCell
            rowId={row.id}
            value={row.driverId}
            selectedLabel={row.driverName}
            onCommit={commitDriverPatch}
          />
        ),
      },
    ]
  }, [commitCargoPatch, commitDriverPatch, isAssign])

  const rules = useMemo(() => {
    const base: FormRules<GrabFormValues> = {
      loadTime: [{ required: true, message: "请选择装货时间" }],
    }
    if (isAssign) return base
    base.quoteAmount = [
      { required: true, message: "请输入报价" },
      {
        validator: (val: unknown) => {
          if (val == null || val === "") {
            return { result: false, message: "请输入报价", type: "error" as const }
          }
          if (Number(val) <= 0) {
            return { result: false, message: "报价须大于 0", type: "error" as const }
          }
          return true
        },
      },
    ]
    base.settleType = [{ required: true, message: "请选择结算方式" }]
    return base
  }, [isAssign])

  const validateCargoRows = useCallback(() => {
    const rows = tableRef.current?.getDataSource() ?? []
    if (!rows.length) {
      MessagePlugin.warning("订单暂无货物明细，无法调度")
      return false
    }
    if (isAssign) {
      const missing = rows.find((row) => row.driverId == null || row.driverId === "")
      if (missing) {
        MessagePlugin.warning(`请为「${missing.cargoName || "货物"}」选择司机`)
        return false
      }
    }
    return true
  }, [isAssign])

  const handleSubmit = useCallback(async () => {
    const values = await form.validate()
    if (values !== true) return
    if (!validateCargoRows()) return

    setSubmitting(true)
    try {
      MessagePlugin.success(isAssign ? "指派成功" : "发布抢单成功")
      onSuccess()
    } finally {
      setSubmitting(false)
    }
  }, [form, isAssign, onSuccess, validateCargoRows])

  const contactText = useMemo(() => {
    if (!detail) return "-"
    return [detail.senderName, maskPhone(String(detail.senderPhone ?? ""))].filter(Boolean).join(" ") || "-"
  }, [detail])

  const originText = useMemo(() => formatRegionText(detail?.originText), [detail?.originText])
  const destinationText = useMemo(() => formatRegionText(detail?.destinationText), [detail?.destinationText])
  const totalWeightText = useMemo(() => {
    if (detail?.totalWeight == null || detail.totalWeight === "") return "-"
    return `${detail.totalWeight} kg`
  }, [detail?.totalWeight])
  const statusTheme = useMemo(
    () => getOrderStatusTagTheme(String(detail?.orderStatus ?? "")),
    [detail?.orderStatus],
  )

  const footer = useMemo(
    () => (
      <>
        <Button variant="outline" onClick={onBack} disabled={submitting}>
          上一步
        </Button>
        <Button variant="outline" onClick={onCancel} disabled={submitting}>
          取消
        </Button>
        <Button theme="primary" loading={submitting} onClick={() => void handleSubmit()}>
          {isAssign ? "确认指派" : "发布抢单"}
        </Button>
      </>
    ),
    [handleSubmit, isAssign, onBack, onCancel, submitting],
  )

  return (
    <BasicDialog
      width={1100}
      visible={visible}
      header={title}
      footer={footer}
      onClose={onCancel}
      confirmLoading={submitting}
    >
      <Loading loading={loading} showOverlay>
        <DriverOptionsContext.Provider value={driverOptions}>
          <div className="dispatch-second__summary">
            <div className="dispatch-second__summary-head">
              <span className="dispatch-second__order-no">{String(detail?.orderNo ?? "-")}</span>
              <Tag theme={statusTheme} variant="light">
                {String(detail?.orderStatusText ?? "-")}
              </Tag>
              <span className="dispatch-second__meta">
                下单时间：{String(detail?.createTime ?? detail?.orderTime ?? "-")}
              </span>
            </div>
            <div className="dispatch-second__grid">
              <SummaryItem label="起运地" value={originText} />
              <SummaryItem label="目的地" value={destinationText} />
              <SummaryItem label="客户期望送达时间" value={String(detail?.expectArriveTime ?? "-")} />
              <SummaryItem label="总重量" value={totalWeightText} />
              <SummaryItem label="联系人" value={contactText} />
            </div>
            {detail?.remark ? (
              <div className="dispatch-second__remark">
                <span className="dispatch-second__label">订单备注：</span>
                <span className="dispatch-second__value">{String(detail.remark)}</span>
              </div>
            ) : null}
          </div>

          <div className="dispatch-second__section-title">{isAssign ? "指派设置" : "抢单设置"}</div>
          <div className="dispatch-second__table-wrap">
            <BasicTable<DispatchCargoRow>
              ref={tableRef}
              rowKey="id"
              columns={columns}
              showPagination={false}
              height={220}
              tableProps={TABLE_PROPS}
            />
          </div>
          <div className="dispatch-second__table-tip">
            {isAssign
              ? "为每票货物选择车型/车长后，可从本公司司机中指定承运人。"
              : "各货物车型/车长将一并发布给司机查看。"}
          </div>

          <Form form={form} labelWidth={110} rules={rules} className="dispatch-second__form">
            <Form.FormItem label="装货时间" name="loadTime" requiredMark>
              <DatePicker
                enableTimePicker
                clearable
                allowInput
                placeholder="请选择装货时间"
                format="YYYY-MM-DD HH:mm:ss"
                valueType="YYYY-MM-DD HH:mm:ss"
                style={DATE_PICKER_STYLE}
              />
            </Form.FormItem>

            {!isAssign && (
              <>
                <Form.FormItem
                  label="报价（元）"
                  name="quoteAmount"
                  requiredMark
                  help="整单报价，请填写司机实际到手金额"
                >
                  <InputNumber
                    theme="normal"
                    min={0}
                    decimalPlaces={2}
                    placeholder="请输入金额"
                    style={INPUT_NUMBER_STYLE}
                  />
                </Form.FormItem>
                <Form.FormItem label="结算方式" name="settleType" requiredMark>
                  <Radio.Group>
                    {DISPATCH_SETTLE_OPTIONS.map((item) => (
                      <Radio key={item.value} value={item.value}>
                        {item.label}
                      </Radio>
                    ))}
                  </Radio.Group>
                </Form.FormItem>
                <Form.FormItem label="对司机可见备注" name="driverRemark">
                  <Textarea
                    placeholder="选填，司机端可见"
                    maxlength={200}
                    autosize={{ minRows: 2, maxRows: 4 }}
                  />
                </Form.FormItem>
              </>
            )}
          </Form>
        </DriverOptionsContext.Provider>
      </Loading>
    </BasicDialog>
  )
}
