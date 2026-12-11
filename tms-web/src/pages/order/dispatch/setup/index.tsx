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
import {
  occupiedDriverIds as fetchOccupiedDriverIds,
  getOrderDetail,
  dispatchVehiclesOrder,
  publishGrabOrder,
} from "@/api/order"
import { vehiclePageQuery } from "@/api/vehicle"
import BasicDialog from "@/components/BasicDialog"
import BasicTable, { type BasicTableRef } from "@/components/BasicTable"
import type { OrderCargoItem, OrderDetail, VehicleRow } from "@/interface"
import { getOrderStatusTagTheme } from "@/pages/order/constants"
import {
  DISPATCH_SETTLE_OPTIONS,
  formatRegionText,
  maskPhone,
  SCHEDULING_METHOD,
  type DispatchCargoRow,
  type SchedulingMethod,
} from "../constants"
import VehicleAssignCell, { GrabVehicleCascader } from "./VehicleAssignCell"
import { applySharedTrip, isSharedDriverLocked, isSharedVehicle } from "./shareTrip"
import { buildAssignCascadeOptions } from "./vehicleCascade"
import "./index.css"

type DispatchSetupProps = {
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
const TABLE_PROPS = { size: "small" as const, maxHeight: 260 }
const EMPTY_OCCUPIED_DRIVERS = new Set<string>()

/**
 * 订单货物项转为调度表格行
 *
 * @param item 订单货物
 * @param index 行序号
 * @returns 调度编辑行
 */

function toDispatchCargoRow(item: OrderCargoItem, index: number): DispatchCargoRow {
  return {
    id: `${item.cargoId ?? item.id ?? `cargo-${index}`}`,
    cargoId: (item?.cargoId != null && `${item.cargoId}`) || undefined,
    cargoName: item?.cargoName || "-",
    quantity: `${item?.quantity ?? "-"}`,
    weight: `${item?.weight ?? "-"}`,
    unitText: item?.unitText || "-",
    unit: item?.unit || "-",
    vehicleType: "不限",
    vehicleLength: "不限",
  }
}

/**
 * 调度摘要区单行展示
 *
 * @param props 标签与取值
 */
const SummaryItem = memo(function SummaryItem(props: { label: string; value?: string | number | null }) {
  const { label, value } = props
  return (
    <div className="dispatch-setup__item">
      <span className="dispatch-setup__label">{label}：</span>
      <span className="dispatch-setup__value">{`${value ?? ""}` || "-"}</span>
    </div>
  )
})

/**
 * 调度第二步：指派本公司司机或发布社会抢单
 *
 * @param props 订单、调度方式与弹窗回调
 */
export default function DispatchSetup(props: DispatchSetupProps) {
  const { visible, orderId, schedulingMethod, title, onCancel, onBack, onSuccess } = props
  const isAssign = schedulingMethod === SCHEDULING_METHOD.assign
  const tableRef = useRef<BasicTableRef<DispatchCargoRow>>(null)
  const orderRequestIdRef = useRef(0)
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [detail, setDetail] = useState<OrderDetail | null>(null)
  const [cargoRows, setCargoRows] = useState<DispatchCargoRow[]>([])
  const [occupiedDriverIds, setOccupiedDriverIds] = useState<Set<string>>(EMPTY_OCCUPIED_DRIVERS)
  const [idleVehicles, setIdleVehicles] = useState<VehicleRow[]>([])

  useEffect(() => {
    if (!visible) {
      setDetail(null)
      setCargoRows([])
      setOccupiedDriverIds(EMPTY_OCCUPIED_DRIVERS)
      setIdleVehicles([])
      return
    }
    if (!orderId) {
      MessagePlugin.warning("缺少订单信息")
      return
    }

    const requestId = ++orderRequestIdRef.current
    let cancelled = false
    setLoading(true)
    const occupiedRequest = isAssign
      ? fetchOccupiedDriverIds().catch(() => [] as Array<string | number>)
      : Promise.resolve([] as Array<string | number>)
    const vehicleRequest = isAssign
      ? vehiclePageQuery<VehicleRow>({ pageNum: 1, pageSize: 500, status: "0" }).catch(() => ({ total: 0, rows: [] as VehicleRow[] }))
      : Promise.resolve({ total: 0, rows: [] as VehicleRow[] })
    Promise.all([getOrderDetail(orderId), occupiedRequest, vehicleRequest])
      .then(([res, occupiedIds, vehiclePage]) => {
        if (cancelled || requestId !== orderRequestIdRef.current) return
        setDetail(res ?? null)
        setOccupiedDriverIds(new Set((occupiedIds ?? []).map((id) => `${id}`)))
        setIdleVehicles(Array.isArray(vehiclePage?.rows) ? vehiclePage.rows : [])
        const cargoList = Array.isArray(res?.cargoList) ? res.cargoList : []
        setCargoRows(cargoList.map((item, index) => toDispatchCargoRow(item, index)))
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
  }, [visible, orderId, form, isAssign])

  /**
   * 指派模式车辆级联选项
   *
   * @returns 级联树与车辆元数据
   */

  const assignCascade = useMemo(
    () => buildAssignCascadeOptions(idleVehicles, occupiedDriverIds),
    [idleVehicles, occupiedDriverIds],
  )

  useEffect(() => {
    if (!visible || loading) return
    tableRef.current?.setTableData(cargoRows)
  }, [visible, loading, cargoRows])

  /**
   * 更新单行货物并防抖刷新合计
   *
   * @param rowId 行主键
   * @param patch 单元格变更字段
   */

  const commitCargoPatch = useCallback((rowId: string | number, patch: Record<string, string>) => {
    setCargoRows((prev) => prev.map((row) => (row.id === `${rowId}` ? { ...row, ...patch } : row)))
  }, [])

  /**
   * 更新指派行并同步同车货物司机
   *
   * @param rowId 货物行 id
   * @param patch 车辆/司机变更
   */

  const commitAssignPatch = useCallback((rowId: string | number, patch: Partial<DispatchCargoRow>) => {
    setCargoRows((prev) => applySharedTrip(prev, `${rowId}`, patch))
  }, [])

  /**
   * 列表表格列配置
   *
   * @returns 表格 columns
   */

  const columns = useMemo<TableProps<DispatchCargoRow>["columns"]>(() => {
    const base: TableProps<DispatchCargoRow>["columns"] = [
      { title: "货物名称", colKey: "cargoName", width: 140, ellipsis: true },
      { title: "件数", colKey: "quantity", width: 80, align: "center" },
      { title: "重量(kg)", colKey: "weight", width: 100, align: "center" },
      { title: "单位", colKey: "unitText", width: 80, align: "center" },
    ]

    if (!isAssign) {
      return [
        ...base,
        {
          title: "需求车型",
          colKey: "vehicleType",
          width: 280,
          cell: ({ row }) => (
            <GrabVehicleCascader
              rowId={row.id}
              vehicleType={row.vehicleType}
              vehicleLength={row.vehicleLength}
              onCommit={commitCargoPatch}
            />
          ),
        },
      ]
    }

    return [
      ...base,
      {
        title: "指派车辆",
        colKey: "vehicleName",
        width: 420,
        cell: ({ row }) => {
          const shared = isSharedVehicle(cargoRows, row)
          const locked = isSharedDriverLocked(cargoRows, row)
          return (
            <VehicleAssignCell
              rowId={row.id}
              row={row}
              options={assignCascade.options}
              metaByVehicleId={assignCascade.metaByVehicleId}
              driverLocked={locked}
              sharedTip={shared ? (locked ? "与同车货物同一司机" : "同车货物共用这名司机") : undefined}
              onCommit={commitAssignPatch}
            />
          )
        },
      },
    ]
  }, [assignCascade, cargoRows, commitAssignPatch, commitCargoPatch, isAssign])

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
          const amount = +`${val}`
          if (!(amount > 0)) {
            return { result: false, message: "报价须大于 0", type: "error" as const }
          }
          return true
        },
      },
    ]
    base.settleType = [{ required: true, message: "请选择结算方式" }]
    return base
  }, [isAssign])

  /**
   * 校验调度货物行是否已选车/司机
   *
   * @returns 是否通过校验
   */

  const validateCargoRows = useCallback(() => {
    const rows = cargoRows
    if (!rows.length) {
      MessagePlugin.warning("订单暂无货物明细，无法调度")
      return false
    }
    if (isAssign) {
      const missingVehicle = rows.find((row) => row.vehicleId == null || row.vehicleId === "")
      if (missingVehicle) {
        MessagePlugin.warning(`请为「${missingVehicle.cargoName ?? "货物"}」选择车辆`)
        return false
      }
      const missingDriver = rows.find((row) => row.driverId == null || row.driverId === "")
      if (missingDriver) {
        MessagePlugin.warning(`「${missingDriver.cargoName ?? "货物"}」绑定司机不可用，请另选本趟司机`)
        return false
      }
    }
    return true
  }, [cargoRows, isAssign])

  /**
   * 校验装货表单与货物行后提交指派或发布抢单
   */

  const handleSubmit = useCallback(async () => {
    const values = await form.validate()
    if (values !== true) return
    if (!validateCargoRows()) return

    setSubmitting(true)
    try {
      if (isAssign) {
        await dispatchVehiclesOrder({
          orderId,
          cargoList: cargoRows.map((row) => ({
            cargoId: row.cargoId,
            vehicleId: row.vehicleId,
            driverId: row.driverId,
          })),
        })
        MessagePlugin.success("指派成功")
      } else {
        const grabValues = form.getFieldsValue(true) as GrabFormValues
        await publishGrabOrder({
          orderId,
          loadTime: grabValues.loadTime,
          quoteAmount: grabValues.quoteAmount,
          settleType: grabValues.settleType,
          driverRemark: grabValues.driverRemark,
          cargoList: cargoRows.map((row) => ({
            cargoId: row.cargoId,
            vehicleType: row.vehicleType,
            vehicleLength: row.vehicleLength,
          })),
        })
        MessagePlugin.success("发布抢单成功")
      }
      onSuccess()
    } finally {
      setSubmitting(false)
    }
  }, [cargoRows, form, isAssign, onSuccess, orderId, validateCargoRows])

  /**
   * 订单联系人展示文案
   *
   * @returns 姓名与脱敏电话
   */

  const contactText = useMemo(() => {
    if (!detail) return "-"
    const text = [detail?.senderName, maskPhone(detail?.senderPhone)].filter((part) => part != null && part !== "").join(" ")
    return text || "-"
  }, [detail])

  /**
   * 起运地展示文案
   *
   * @returns 格式化后的地区
   */

  const originText = useMemo(() => formatRegionText(detail?.originText), [detail?.originText])
  /**
   * 目的地展示文案
   *
   * @returns 格式化后的地区
   */

  const destinationText = useMemo(() => formatRegionText(detail?.destinationText), [detail?.destinationText])
  /**
   * 总重量展示文案
   *
   * @returns 带单位的重量或占位
   */

  const totalWeightText = useMemo(() => {
    if (detail?.totalWeight == null) return "-"
    return `${detail.totalWeight} kg`
  }, [detail?.totalWeight])
  /**
   * 订单状态 Tag 主题
   *
   * @returns Tag theme
   */

  const statusTheme = useMemo(() => getOrderStatusTagTheme(detail?.orderStatus), [detail?.orderStatus])

  /**
   * 弹窗底部操作按钮
   *
   * @returns 底部按钮区
   */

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
      width={1280}
      visible={visible}
      header={title}
      footer={footer}
      onClose={onCancel}
      confirmLoading={submitting}
    >
      <Loading loading={loading} showOverlay>
        <div className="dispatch-setup__summary">
          <div className="dispatch-setup__summary-head">
            <span className="dispatch-setup__order-no">{detail?.orderNo ?? "-"}</span>
            <Tag theme={statusTheme} variant="light">
              {detail?.orderStatusText ?? "-"}
            </Tag>
            <span className="dispatch-setup__meta">
              下单时间：{detail?.createTime ?? detail?.orderTime ?? "-"}
            </span>
          </div>
          <div className="dispatch-setup__grid">
            <SummaryItem label="起运地" value={originText} />
            <SummaryItem label="目的地" value={destinationText} />
            <SummaryItem label="客户期望送达时间" value={detail?.expectArriveTime ?? "-"} />
            <SummaryItem label="总重量" value={totalWeightText} />
            <SummaryItem label="联系人" value={contactText} />
          </div>
          {detail?.remark ? (
            <div className="dispatch-setup__remark">
              <span className="dispatch-setup__label">订单备注：</span>
              <span className="dispatch-setup__value">{detail.remark}</span>
            </div>
          ) : null}
        </div>

        <div className="dispatch-setup__section-title">{isAssign ? "指派设置" : "抢单设置"}</div>

        <Form form={form} labelWidth={110} rules={rules} className="dispatch-setup__form">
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
                <Textarea placeholder="选填，司机端可见" maxlength={200} autosize={{ minRows: 2, maxRows: 4 }} />
              </Form.FormItem>
            </>
          )}
        </Form>

        <div className="dispatch-setup__table-wrap">
          <BasicTable<DispatchCargoRow>
            ref={tableRef}
            rowKey="id"
            columns={columns}
            showPagination={false}
            height={260}
            tableProps={TABLE_PROPS}
          />
        </div>
        <div className="dispatch-setup__table-tip">
          {isAssign
            ? "按车型 → 车长 → 司机选择车辆。绑定司机空闲会自动带入；忙碌时可另选本趟司机。多件货选同一辆车会合并为一张运单。"
            : "按车型 → 车长选择需求，将一并发布给社会司机查看。"}
        </div>
      </Loading>
    </BasicDialog>
  )
}
