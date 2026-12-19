import AreaCascader from "@/components/AreaCascader"
import BasicForm from "@/components/BasicForm"
import BasicTable, { BasicTableRef } from "@/components/BasicTable"
import ContentSection from "@/components/ContentSection"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { CargoRow, FormConfig, OrderWizardState, RootState } from "@/interface"
import { useCallback, useEffect, useMemo, useReducer, useRef } from "react"
import type { TableProps } from "tdesign-react"
import { Button, DatePicker, Form } from "tdesign-react"
import { PartyInfoCard, PartyInfoPair } from "../components/PartyInfoCard"
import "../components/orderWizard/index.css"
import { getOrderDetail as fetchOrderDetail } from "@/api/order"
import { useSearchParams } from "react-router-dom"
import { useSelector } from "react-redux"
import {
  ADDRESS_COL,
  calcCargoTotals,
  CARGO_TABLE_PROPS,
  formatCargoTotal,
  initialOrderWizardState,
  PARTY_COL,
  toCargoRow,
} from "../constants"
import { useCloseTab } from "@/hooks/use-close-tab"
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
 * 订单详情页（表单与货物表只读展示）
 */
export default function OrderWizard() {
  const tableRef = useRef<BasicTableRef<CargoRow>>(null)
  const [baseInfoForm] = Form.useForm()
  const [senderForm] = Form.useForm()
  const [receiverForm] = Form.useForm()
  const [searchParams] = useSearchParams()
  const [state, dispatch] = useReducer(orderWizardReducer, initialOrderWizardState)
  const closeTab = useCloseTab()
  const companyId = useSelector((state: RootState) => state.user.userInfo?.companyId)
  const companyName = useSelector((state: RootState) => state.user.userInfo?.companyName)
  const { cargoTotals, loading } = state
  /**
   * 根据表格数据重算货物数量与重量合计
   */

  const refreshCargoTotals = useCallback(() => {
    const rows = tableRef.current?.getDataSource() ?? []
    dispatch({ cargoTotals: calcCargoTotals(rows) })
  }, [])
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
        component: <InputText disabled />,
      },
      {
        name: "carrierName",
        label: "承运商名称",
        component: <InputText disabled />,
      },
      {
        name: "createTime",
        label: "下单时间",
        component: <InputText disabled />,
      },
      {
        name: "takeOrderTime",
        label: "接单时间",
        component: <InputText disabled />,
      },
      {
        name: "orderSourceText",
        label: "订单来源",
        component: <InputText disabled />,
      },
      {
        name: "orderStatusText",
        label: "订单状态",
        component: <InputText disabled />,
      },
      {
        name: "transportTypeText",
        label: "运输类型",
        component: <InputText disabled />,
      },
      {
        name: "expectArriveTime",
        label: "期望送达时间",
        component: (
          <DatePicker
            clearable
            enableTimePicker
            allowInput
            placeholder="请选择期望送达时间"
            format="YYYY-MM-DD HH:mm:ss"
            valueType="YYYY-MM-DD HH:mm:ss"
            className="w-full"
            disabled
          />
        ),
      },
      {
        name: "customerQuote",
        label: "客户报价",
        component: <InputText clearable placeholder="请输入" positive decimalPlaces={2} suffix="元" disabled />,
      },
      {
        name: "estimatedMileage",
        label: "预计运输里程",
        component: <InputText clearable placeholder="请输入" positive decimalPlaces={1} suffix="km" disabled />,
      },
      {
        name: "remark",
        label: "备注",
        component: <InputText textarea clearable placeholder="请输入" autosize={{ minRows: 2, maxRows: 3 }} disabled />,
        colProps: { xs: 12, xl: 12 },
      },
    ],
    [],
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
        component: <InputText clearable placeholder="请输入" disabled />,
        colProps: PARTY_COL,
      },
      {
        name: "senderPhone",
        label: "联系电话",
        rules: [
          { required: true, message: "请输入联系电话" },
          { pattern: /^(1\d{10}|0\d{2,3}-?\d{7,8})$/, message: "请输入正确的联系电话" },
        ],
        component: <InputText clearable placeholder="请输入" maxlength={11} disabled />,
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
            disabled
          />
        ),
        colProps: PARTY_COL,
      },
      {
        name: "senderAddress",
        label: "发货地址",
        rules: [{ required: true, message: "请输入发货地址" }],
        component: (
          <InputText textarea maxlength={200} placeholder="请输入" autosize={{ minRows: 2, maxRows: 3 }} disabled />
        ),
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
        component: <InputText clearable placeholder="请输入" disabled />,
        colProps: PARTY_COL,
      },
      {
        name: "receiverPhone",
        label: "联系电话",
        rules: [
          { required: true, message: "请输入联系电话" },
          { pattern: /^(1\d{10}|0\d{2,3}-?\d{7,8})$/, message: "请输入正确的联系电话" },
        ],
        component: <InputText clearable placeholder="请输入" maxlength={11} disabled />,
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
            disabled
          />
        ),
        colProps: PARTY_COL,
      },
      {
        name: "receiverAddress",
        label: "收货地址",
        rules: [{ required: true, message: "请输入收货地址" }],
        component: (
          <InputText textarea maxlength={200} placeholder="请输入" autosize={{ minRows: 2, maxRows: 3 }} disabled />
        ),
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
        ellipsis: true,
      },
      {
        title: "货物类型",
        colKey: "cargoTypeText",
        width: 180,
        align: "center",
        ellipsis: true,
      },
      {
        title: "数量",
        colKey: "quantity",
        width: 180,
        align: "center",
        ellipsis: true,
      },
      {
        title: "单位",
        colKey: "unitText",
        width: 130,
        align: "center",
        ellipsis: true,
      },
      {
        title: "重量（kg）",
        colKey: "weight",
        width: 180,
        align: "center",
        ellipsis: true,
      },
    ],
    [refreshCargoTotals],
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
  return (
    <ContentSection loading={loading}>
      <ContentSection.Content>
        <LayoutTitle title="基础信息" className="rounded-none bg-transparent">
          <div className="order-wizard-basic flex flex-col gap-3">
            <BasicForm form={baseInfoForm} formConfig={basicFormConfig} labelWidth={110} gutter={[16, 22]} />
            <PartyInfoPair
              sender={<PartyInfoCard variant="sender" formConfig={senderFormConfig} form={senderForm} mode="detail" />}
              receiver={
                <PartyInfoCard variant="receiver" formConfig={receiverFormConfig} form={receiverForm} mode="detail" />
              }
            />
          </div>
        </LayoutTitle>
        <LayoutTitle title="货物信息" className="rounded-none bg-transparent">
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
        <Button
          theme="default"
          onClick={() => {
            closeTab({ path: "/order" })
          }}
        >
          关闭
        </Button>
      </ContentSection.Footer>
    </ContentSection>
  )
}
