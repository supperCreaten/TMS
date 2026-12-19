import AreaCascader from "@/components/AreaCascader"
import BasicForm from "@/components/BasicForm"
import BasicTable, { BasicTableRef } from "@/components/BasicTable"
import ContentSection from "@/components/ContentSection"
import EditableSelectCell from "@/components/EditableSelectCell"
import EditableTextCell from "@/components/EditableTextCell"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { CargoRow, FormConfig, OrderWizardState, PageType, RootState } from "@/interface"
import { formartPositiveInteger } from "@/utils/format/decimal"
import { validateTableDataSource } from "@/utils/table"
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react"
import type { TableProps } from "tdesign-react"
import { Button, DatePicker, Form, MessagePlugin, Select } from "tdesign-react"
import { AddIcon } from "tdesign-icons-react"
import {
  ADDRESS_COL,
  calcCargoTotals,
  CARGO_TABLE_PROPS,
  CARGO_TABLE_RULES,
  createEmptyCargoRow,
  formatCargoTotal,
  initialOrderWizardState,
  ORDER_DICT,
  PARTY_COL,
  toCargoRow,
} from "../../constants"
import { PartyInfoCard, PartyInfoPair } from "../PartyInfoCard"
import "./index.css"
import { getOrderDetail as fetchOrderDetail, updateOrder, insertOrder } from "@/api/order"
import useDict from "@/hooks/use-dict"
import { useSearchParams } from "react-router-dom"
import { useSelector } from "react-redux"
import { resetForms, setFormsValues } from "@/utils/form"
/**
 * 订单向导局部状态合并
 *
 * @param state 当前状态
 * @param patch 待合并字段
 * @returns 新状态
 */

function orderWizardReducer(state: OrderWizardState, patch: Partial<OrderWizardState>): OrderWizardState {
  return { ...state, ...patch }
}
/**
 * 订单新建 / 编辑向导（基础信息、收发货、货物表）
 *
 * @param props 页面模式 create | edit
 */
export default function OrderWizard(props: { mode: PageType }) {
  const { mode } = props
  const tableRef = useRef<BasicTableRef<CargoRow>>(null)
  const [baseInfoForm] = Form.useForm()
  const [senderForm] = Form.useForm()
  const [receiverForm] = Form.useForm()
  const [searchParams] = useSearchParams()
  const [state, dispatch] = useReducer(orderWizardReducer, initialOrderWizardState)
  const companyId = useSelector((state: RootState) => state.user.userInfo?.companyId)
  const companyName = useSelector((state: RootState) => state.user.userInfo?.companyName)
  const { cargoTotals, loading, submitting, sendAreaList, receiverAreaList } = state
  const dict = useDict([ORDER_DICT.orderSource, ORDER_DICT.transportType, ORDER_DICT.cargoType, ORDER_DICT.cargoUnit])
  const orderSourceOptions = dict[ORDER_DICT.orderSource] ?? []
  const transportTypeOptions = dict[ORDER_DICT.transportType] ?? []
  const cargoTypeOptions = dict[ORDER_DICT.cargoType] ?? []
  const cargoUnitOptions = dict[ORDER_DICT.cargoUnit] ?? []
  const totalsTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  /**
   * 根据表格数据重算货物数量与重量合计
   */

  const refreshCargoTotals = useCallback(() => {
    const rows = tableRef.current?.getDataSource() ?? []
    dispatch({ cargoTotals: calcCargoTotals(rows) })
  }, [])
  /**
   * 更新单行货物并防抖刷新合计
   *
   * @param rowId 行主键
   * @param patch 单元格变更字段
   */

  const commitCargoPatch = useCallback(
    (rowId: string | number, patch: Partial<CargoRow>) => {
      tableRef.current?.updateRowByKey(rowId, patch)
      // 仅数量/重量影响合计；防抖避免连改多格时整页连闪
      if (!("quantity" in patch || "weight" in patch)) return
      clearTimeout(totalsTimerRef.current)
      totalsTimerRef.current = setTimeout(() => refreshCargoTotals(), 120)
    },
    [refreshCargoTotals],
  )
  useEffect(
    () => () => {
      clearTimeout(totalsTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    tableRef.current?.setTableData([createEmptyCargoRow()])
    refreshCargoTotals()
  }, [refreshCargoTotals])
  useEffect(() => {
    const orderId = searchParams.get("orderId")
    if (!orderId) {
      baseInfoForm.setFieldsValue({
        ...baseInfoForm.getFieldsValue(true),
        customerId: companyId,
        customerName: companyName,
      })
    }
    orderId && getOrderDetail(orderId)
  }, [])
  /**
   * 基础信息表单字段配置
   *
   * @returns 基础信息表单项
   */

  const basicFormConfig = useMemo<FormConfig[]>(
    () => [
      {
        name: "orderNo",
        label: "订单编号",
        component: <InputText placeholder="自动生成" disabled />,
      },
      {
        name: "customerName",
        label: "客户名称",
        rules: [{ required: true, message: "请选择客户名称" }],
        component: <InputText disabled />,
      },
      ...(mode === "edit"
        ? [
            {
              name: "carrierName",
              label: "承运商名称",
              component: <InputText disabled />,
            },
          ]
        : []),
      {
        name: "createTime",
        label: "下单时间",
        component: <InputText disabled />,
      },
      ...(mode === "edit"
        ? [
            {
              name: "takeOrderTime",
              label: "接单时间",
              component: <InputText disabled />,
            },
          ]
        : []),
      {
        name: "orderSource",
        label: "订单来源",
        rules: [{ required: true, message: "请选择订单来源" }],
        component: <Select placeholder="请选择订单来源" clearable filterable options={orderSourceOptions} />,
      },
      {
        name: "transportType",
        label: "运输类型",
        rules: [{ required: true, message: "请选择运输类型" }],
        component: <Select placeholder="请选择运输类型" clearable filterable options={transportTypeOptions} />,
      },
      {
        name: "expectArriveTime",
        label: "期望送达时间",
        rules: [{ required: true, message: "请选择期望送达时间" }],
        component: (
          <DatePicker
            clearable
            enableTimePicker
            allowInput
            placeholder="请选择期望送达时间"
            format="YYYY-MM-DD HH:mm:ss"
            valueType="YYYY-MM-DD HH:mm:ss"
            className="w-full"
          />
        ),
      },
      {
        name: "customerQuote",
        label: "客户报价",
        rules: [{ required: true, message: "请输入客户报价" }],
        component: <InputText clearable placeholder="请输入" positive decimalPlaces={2} suffix="元" />,
      },
      {
        name: "estimatedMileage",
        label: "预计运输里程",
        component: <InputText clearable placeholder="请输入" positive decimalPlaces={1} suffix="km" />,
      },
      {
        name: "remark",
        label: "备注",
        component: <InputText textarea clearable placeholder="请输入" autosize={{ minRows: 2, maxRows: 3 }} />,
        colProps: { xs: 12, xl: 12 },
      },
    ],
    [mode, orderSourceOptions, transportTypeOptions],
  )
  /**
   * 发货人信息表单字段配置
   *
   * @returns 发货方表单项
   */

  const senderFormConfig = useMemo<FormConfig[]>(
    () => [
      {
        name: "senderName",
        label: "发货人",
        rules: [{ required: true, message: "请输入发货人" }],
        component: <InputText clearable placeholder="请输入" />,
        colProps: PARTY_COL,
      },
      {
        name: "senderPhone",
        label: "联系电话",
        rules: [
          { required: true, message: "请输入联系电话" },
          { pattern: /^(1\d{10}|0\d{2,3}-?\d{7,8})$/, message: "请输入正确的联系电话" },
        ],
        component: <InputText clearable placeholder="请输入" maxlength={11} />,
        colProps: PARTY_COL,
      },
      {
        name: "origin",
        label: "始发地",
        rules: [{ required: true, message: "请选择始发地" }],
        component: (
          <AreaCascader
            placeholder="请选择始发地"
            onChange={(_value, context) => {
              const { node } = context
              const data = node?.getPath()
              const list = data?.map((item) => `${item?.label ?? ""}`) ?? []
              dispatch({ sendAreaList: list })
            }}
          />
        ),
        colProps: PARTY_COL,
      },
      {
        name: "senderAddress",
        label: "发货地址",
        rules: [{ required: true, message: "请输入发货地址" }],
        component: <InputText textarea maxlength={200} placeholder="请输入" autosize={{ minRows: 2, maxRows: 3 }} />,
        colProps: ADDRESS_COL,
      },
    ],
    [],
  )
  /**
   * 收货人信息表单字段配置
   *
   * @returns 收货方表单项
   */

  const receiverFormConfig = useMemo<FormConfig[]>(
    () => [
      {
        name: "receiverName",
        label: "收货人",
        rules: [{ required: true, message: "请输入收货人" }],
        component: <InputText clearable placeholder="请输入" />,
        colProps: PARTY_COL,
      },
      {
        name: "receiverPhone",
        label: "联系电话",
        rules: [
          { required: true, message: "请输入联系电话" },
          { pattern: /^(1\d{10}|0\d{2,3}-?\d{7,8})$/, message: "请输入正确的联系电话" },
        ],
        component: <InputText clearable placeholder="请输入" maxlength={11} />,
        colProps: PARTY_COL,
      },
      {
        name: "destination",
        label: "目的地",
        rules: [{ required: true, message: "请选择目的地" }],
        component: (
          <AreaCascader
            placeholder="请选择目的地"
            onChange={(_value, context) => {
              const { node } = context
              const data = node?.getPath()
              const list = data?.map((item) => `${item?.label ?? ""}`) ?? []
              dispatch({ receiverAreaList: list })
            }}
          />
        ),
        colProps: PARTY_COL,
      },
      {
        name: "receiverAddress",
        label: "收货地址",
        rules: [{ required: true, message: "请输入收货地址" }],
        component: <InputText textarea maxlength={200} placeholder="请输入" autosize={{ minRows: 2, maxRows: 3 }} />,
        colProps: ADDRESS_COL,
      },
    ],
    [],
  )

  /**
   * 列表表格列配置
   *
   * @returns 表格 columns
   */

  const columns = useMemo<TableProps<CargoRow>["columns"]>(
    () => [
      {
        title: "序号",
        colKey: "index",
        width: 80,
        align: "center",
        fixed: "left",
        cell: ({ rowIndex }) => rowIndex + 1,
      },
      {
        title: "货物名称",
        colKey: "cargoName",
        width: 300,
        align: "center",
        cell: ({ row }) => (
          <EditableTextCell
            rowId={row.id}
            field="cargoName"
            value={row.cargoName}
            textarea
            autosize={{ minRows: 1, maxRows: 3 }}
            onCommit={commitCargoPatch}
          />
        ),
      },
      {
        title: "货物类型",
        colKey: "cargoType",
        width: 180,
        align: "center",
        cell: ({ row }) => (
          <EditableSelectCell
            rowId={row.id}
            field="cargoType"
            value={row.cargoType}
            options={cargoTypeOptions}
            placeholder="请选择货物类型"
            onCommit={commitCargoPatch}
          />
        ),
      },
      {
        title: "数量",
        colKey: "quantity",
        width: 180,
        align: "center",
        cell: ({ row }) => (
          <EditableTextCell
            rowId={row.id}
            field="quantity"
            value={row.quantity}
            inputRule={formartPositiveInteger}
            onCommit={commitCargoPatch}
          />
        ),
      },
      {
        title: "单位",
        colKey: "unit",
        width: 130,
        align: "center",
        cell: ({ row }) => (
          <EditableSelectCell
            rowId={row.id}
            field="unit"
            value={row.unit}
            options={cargoUnitOptions}
            placeholder="请选择"
            onCommit={commitCargoPatch}
          />
        ),
      },
      {
        title: "重量（kg）",
        colKey: "weight",
        width: 180,
        align: "center",
        cell: ({ row }) => (
          <EditableTextCell
            rowId={row.id}
            field="weight"
            value={row.weight}
            positive
            decimalPlaces={2}
            onCommit={commitCargoPatch}
          />
        ),
      },
      {
        title: "操作",
        colKey: "operation",
        width: 100,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <Button
            theme="danger"
            variant="text"
            onClick={() => {
              tableRef.current?.removeRowByKey(row.id)
              refreshCargoTotals()
            }}
          >
            删除
          </Button>
        ),
      },
    ],
    [commitCargoPatch, refreshCargoTotals, cargoTypeOptions, cargoUnitOptions],
  )
  /**
   * 拉取订单详情并回填表单与货物表
   *
   * @param orderId 订单 id
   */
  const getOrderDetail = useCallback(
    async (orderId: string) => {
      if (!orderId) return
      resetForms([baseInfoForm, senderForm, receiverForm])
      dispatch({ loading: true })
      const data = await fetchOrderDetail(orderId).finally(() => {
        dispatch({ loading: false })
      })
      const { cargoList, ...formValues } = data ?? {}
      setFormsValues([
        { form: baseInfoForm, values: formValues },
        { form: senderForm, values: formValues },
        { form: receiverForm, values: formValues },
      ])
      tableRef.current?.setTableData((cargoList ?? []).map(toCargoRow))
      refreshCargoTotals()
      if (Array.isArray(formValues.originText)) {
        dispatch({ sendAreaList: formValues.originText })
      }
      if (Array.isArray(formValues.destinationText)) {
        dispatch({ receiverAreaList: formValues.destinationText })
      }
    },
    [baseInfoForm, senderForm, receiverForm, refreshCargoTotals],
  )
  /**
   * 校验基础信息、收发货与货物表后新增或更新订单
   */
  const handleSubmit = useCallback(async () => {
    await Promise.all([baseInfoForm.validate(), senderForm.validate(), receiverForm.validate()])
    const result = validateTableDataSource(() => tableRef.current?.getDataSource() ?? [], {
      rules: CARGO_TABLE_RULES,
      minRows: 1,
      minRowsMessage: "请至少添加一条货物信息",
    })
    if (!result?.valid) return
    dispatch({ submitting: true })
    const baseInfo = baseInfoForm.getFieldsValue(true)
    const sender = senderForm.getFieldsValue(true)
    const receiver = receiverForm.getFieldsValue(true)
    const cargoList = tableRef.current?.getDataSource()
    const orderId = searchParams.get("orderId")
    const data = { ...baseInfo, ...sender, ...receiver, sendAreaList, receiverAreaList, cargoList }
    const params = orderId ? { orderId, ...data } : data
    const request = orderId ? updateOrder : insertOrder
    await request(params).finally(() => dispatch({ submitting: false }))
    MessagePlugin.success(orderId ? "修改订单成功" : "新增订单成功")
  }, [baseInfoForm, senderForm, receiverForm, searchParams, sendAreaList, receiverAreaList])
  return (
    <ContentSection loading={loading}>
      <ContentSection.Content>
        <LayoutTitle title="基础信息" className="rounded-none bg-transparent">
          <div className="order-wizard-basic flex flex-col gap-3">
            <BasicForm form={baseInfoForm} formConfig={basicFormConfig} labelWidth={110} gutter={[16, 0]} />
            <PartyInfoPair
              sender={<PartyInfoCard variant="sender" formConfig={senderFormConfig} form={senderForm} />}
              receiver={<PartyInfoCard variant="receiver" formConfig={receiverFormConfig} form={receiverForm} />}
            />
          </div>
        </LayoutTitle>
        <LayoutTitle
          title="货物信息"
          className="rounded-none bg-transparent"
          actions={
            <Button
              theme="primary"
              icon={<AddIcon />}
              onClick={() => {
                tableRef.current?.addRow(createEmptyCargoRow(), "end")
                refreshCargoTotals()
              }}
            >
              添加货物
            </Button>
          }
        >
          <BasicTable<CargoRow>
            ref={tableRef}
            columns={columns}
            rowKey="id"
            showPagination={false}
            height={480}
            tableProps={CARGO_TABLE_PROPS}
          />
          <div className="order-wizard-cargo__summary">
            <span className="order-wizard-cargo__summary-label">合计</span>
            <div className="order-wizard-cargo__summary-metrics">
              <span>总数量：{formatCargoTotal(cargoTotals.quantity)}</span>
              <span>总质量：{formatCargoTotal(cargoTotals.weight, 2)}kg</span>
            </div>
          </div>
        </LayoutTitle>
      </ContentSection.Content>
      <ContentSection.Footer>
        <Button theme="default">关闭</Button>
        <Button theme="primary" loading={submitting} onClick={handleSubmit}>
          保存
        </Button>
      </ContentSection.Footer>
    </ContentSection>
  )
}
