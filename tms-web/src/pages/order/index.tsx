import BasicTable, { BasicTableRef } from "@/components/BasicTable"
import BasicTab from "@/components/BasicTab"
import TableSection from "@/components/TableSection"
import SearchBox, { SearchBoxRef } from "@/components/SearchBox"
import MoreActions from "@/components/MoreActions"
import InputText from "@/components/InputText"
import TableLink from "@/components/TableLink"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { AddIcon, DeleteIcon, FileExportIcon } from "tdesign-icons-react"
import { Button, DateRangePicker, MessagePlugin, Tag, type TableProps } from "tdesign-react"
import type { FormConfig, OrderRow, OrderTakeResult } from "@/interface"
import { takeOrder, deleteOrder, orderPageQuery } from "@/api/order"
import { getParams } from "@/utils/methods"
import DispatchMethod from "./dispatch/method"
import { useNavigate } from "react-router-dom"
import { getOrderStatusTagTheme, ORDER_STATUS_TABS } from "./constants"
import { useSelector } from "react-redux"
import { selectUserScope } from "@/store/modules/user"
import DispatchSetup from "./dispatch/setup"
import { SCHEDULING_METHOD, type SchedulingMethod } from "./dispatch/constants"
import RelatedWaybillsDialog from "./components/RelatedWaybillsDialog"
import { useOrgType } from "@/hooks/use-org-type-search"

const ORDER_ACTION_BTN_STYLE = { padding: "0 4px" }
const ORDER_ACTION_BTN_PROPS = { size: "small" as const, style: ORDER_ACTION_BTN_STYLE }
/**
 * 根据接单/取消接单接口结果弹出对应提示
 *
 * @param res 接单操作返回体
 * @param fallback 无 message 时的默认文案
 */
function notifyTakeResult(res: OrderTakeResult | void, fallback: string) {
  const text = res?.message?.trim()
  const message = text || fallback
  const hasAlready = (res?.alreadyAcceptedOrderNos?.length ?? 0) > 0
  const hasSkipped = (res?.skippedOrderNos?.length ?? 0) > 0
  const hasSuccess = (res?.successOrderNos?.length ?? 0) > 0
  if (hasAlready || hasSkipped) {
    MessagePlugin.warning(message)
    return
  }
  if (hasSuccess) {
    MessagePlugin.success(message)
    return
  }
  MessagePlugin.info(message)
}

/**
 * 订单列表（接单、调度、批量操作入口）
 */
export default function order() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<OrderRow>>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const [visible, setVisible] = useState(false)
  const [nextVisible, setNextVisible] = useState(false)
  const [dispatchOrderId, setDispatchOrderId] = useState<string | number>()
  const [schedulingMethod, setSchedulingMethod] = useState<SchedulingMethod | "">("")
  const [dispatchTitle, setDispatchTitle] = useState<string>("")
  const [totalInfo, setTotalInfo] = useState<Record<string, string>>({})
  const [activeTab, setActiveTab] = useState<string>("all")
  const [waybillOrder, setWaybillOrder] = useState<Pick<OrderRow, "orderId" | "orderNo"> | null>(null)
  const skipStatusRefreshRef = useRef(true)
  const navigate = useNavigate()
  const { permissions } = useSelector(selectUserScope)
  const { isCustomer, isCarrier } = useOrgType()
  /** 状态筛选变化后重查列表（跳过首屏，避免与表格 autoRequest 重复） */
  useEffect(() => {
    if (skipStatusRefreshRef.current) {
      skipStatusRefreshRef.current = false
      return
    }
    tableRef.current?.refresh({ resetCurrent: true })
  }, [activeTab])
  /**
   * 搜索区表单项配置
   *
   * @returns 查询表单字段列表
   */

  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "客户名称",
        name: "customerName",
        component: <InputText clearable placeholder="请输入客户名称" />,
      },
      {
        label: "承运商名称",
        name: "carrierName",
        component: <InputText clearable placeholder="请输入承运商名称" />,
      },
      {
        label: "下单时间",
        name: "orderTimeRange",
        component: (
          <DateRangePicker
            clearable
            placeholder={["开始日期", "结束日期"]}
            format="YYYY-MM-DD"
            valueType="YYYY-MM-DD"
          />
        ),
      },
    ],
    [],
  )
  /**
   * 列表表格列配置
   *
   * @returns 表格 columns
   */

  const columns = useMemo<TableProps<OrderRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "订单编号",
        colKey: "orderNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) =>
          row.orderNo ? (
            <TableLink onClick={() => navigate(`/order/detail/?orderId=${row?.orderId}`)}>{row.orderNo}</TableLink>
          ) : (
            "-"
          ),
      },
      {
        title: "关联运单",
        colKey: "waybillNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => {
          if (!row.waybillNo) return "-"
          const count = row.waybillNo.split(",").filter(Boolean).length
          return (
            <TableLink
              title={row.waybillNo}
              onClick={() => setWaybillOrder({ orderId: row.orderId, orderNo: row.orderNo })}
            >
              {count}
            </TableLink>
          )
        },
      },
      {
        title: "始发地",
        colKey: "originText",
        width: 160,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => {
          if (!row?.originText?.length) return "-"
          return row?.originText.join("/")
        },
      },
      {
        title: "目的地",
        colKey: "destinationText",
        width: 160,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => {
          if (!row?.destinationText?.length) return "-"
          return row?.destinationText.join("/")
        },
      },
      { title: "客户名称", colKey: "customerName", width: 140, align: "center", ellipsis: true },
      { title: "承运商名称", colKey: "carrierName", width: 140, align: "center", ellipsis: true },
      {
        title: "订单状态",
        colKey: "orderStatus",
        width: 110,
        align: "center",
        cell: ({ row }) => (
          <Tag theme={getOrderStatusTagTheme(row?.orderStatus)} variant="light">
            {row?.orderStatusText ?? "-"}
          </Tag>
        ),
      },
      {
        title: "发货信息",
        colKey: "senderInfo",
        width: 180,
        ellipsis: true,
        cell: ({ row }) =>
          [row?.senderName, row?.senderPhone, row?.senderAddress]
            .filter((part) => part != null && part !== "")
            .join(" / ") || "-",
      },
      {
        title: "收货信息",
        colKey: "receiverInfo",
        width: 180,
        ellipsis: true,
        cell: ({ row }) =>
          [row?.receiverName, row?.receiverPhone, row?.receiverAddress]
            .filter((part) => part != null && part !== "")
            .join(" / ") || "-",
      },
      {
        title: "客户期望送达时间",
        colKey: "expectArriveTime",
        width: 170,
        align: "center",
        ellipsis: true,
      },
      {
        title: "客户报价(元)",
        colKey: "customerQuote",
        width: 150,
        align: "center",
        ellipsis: true,
      },
      {
        title: "订单类型",
        colKey: "transportTypeText",
        width: 100,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => row?.transportTypeText || row?.transportType || "-",
      },
      { title: "货物数量", colKey: "totalQuantity", width: 100, align: "center" },
      { title: "总重量(kg)", colKey: "totalWeight", width: 100, align: "center" },
      {
        title: "订单来源",
        colKey: "orderSourceText",
        width: 110,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => row?.orderSourceText || row?.orderSource || "-",
      },
      { title: "订单备注", colKey: "remark", width: 160, align: "center", ellipsis: true },
      { title: "下单时间", colKey: "createTime", width: 170, align: "center", ellipsis: true },
      { title: "接单时间", colKey: "takeOrderTime", width: 170, align: "center", ellipsis: true },
      { title: "创建人", colKey: "createBy", width: 100, align: "center", ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 120,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <MoreActions
            actionButtonProps={ORDER_ACTION_BTN_PROPS}
            moreButtonProps={ORDER_ACTION_BTN_PROPS}
            items={[
              {
                key: "edit",
                label: "修改",
                visible: permissions.includes("order:edit") && row?.orderStatus === "pending_accept" && isCustomer,
                onClick: () => {
                  navigate(`/order/edit/?orderId=${row?.orderId}`)
                },
              },
              {
                key: "takeOrder",
                label: "接单",
                visible: permissions.includes("order:take") && row?.orderStatus === "pending_accept" && isCarrier,
                onClick: async () => {
                  const res = await takeOrder("take", [row?.orderId])
                  notifyTakeResult(res, "接单成功")
                  tableRef.current?.refresh()
                },
              },
              {
                key: "cancelTakeOrder",
                label: "取消接单",
                visible: permissions.includes("order:cancelTake") && row?.orderStatus === "accepted" && isCarrier,
                onClick: async () => {
                  const res = await takeOrder("cancel", [row?.orderId])
                  notifyTakeResult(res, "取消接单成功")
                  tableRef.current?.refresh()
                },
              },
              {
                key: "schedule",
                label: "调度",
                visible: permissions.includes("order:schedule") && row?.orderStatus === "accepted" && isCarrier,
                onClick: () => {
                  setDispatchOrderId(row?.orderId)
                  setSchedulingMethod("")
                  setDispatchTitle("")
                  setVisible(true)
                },
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("order:delete") && row?.orderStatus === "pending_accept" && isCustomer,
                onClick: async () => {
                  await deleteOrder([row?.orderId])
                  MessagePlugin.success("删除订单成功")
                  tableRef.current?.refresh()
                },
              },
            ]}
          />
        ),
      },
    ],
    [navigate, permissions],
  )
  /**
   * 状态统计数据
   *
   * @returns 状态统计数据
   */
  const tabList = useMemo(() => {
    return ORDER_STATUS_TABS.map((tab) => ({
      ...tab,
      label: `${tab.label} (${totalInfo?.[tab.value] ?? 0})`,
    }))
  }, [totalInfo])

  const requestOrderPage = useCallback(async (params: Record<string, unknown>) => {
    const data = await orderPageQuery<OrderRow>(params)
    const nextInfo = data?.totalInfo ?? {}
    setTotalInfo((prev) => {
      const keysA = Object.keys(prev)
      const keysB = Object.keys(nextInfo)
      if (keysA.length === keysB.length && keysA.every((key) => prev[key] === nextInfo[key])) {
        return prev
      }
      return nextInfo
    })
    return data
  }, [])
  const buildSearchParams = useCallback(() => {
    const raw = searchRef.current?.getFieldsValue(true) ?? {}
    const { orderTimeRange, ...rest } = raw as Record<string, unknown>
    const params = getParams(rest)
    if (Array.isArray(orderTimeRange) && orderTimeRange[0] && orderTimeRange[1]) {
      params.beginOrderTime = orderTimeRange[0]
      params.endOrderTime = orderTimeRange[1]
    }
    params.orderStatus = ""
    if (activeTab !== "all") {
      params.orderStatus = activeTab
    }
    return params
  }, [activeTab])
  /**
   * 触发列表重新查询（重置到第一页）
   */

  const handleSearch = () => {
    tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 关闭调度方式选择弹窗并清空订单上下文
   */

  const closeDispatchStep1 = useCallback(() => {
    setVisible(false)
    setDispatchOrderId(undefined)
  }, [])

  /**
   * 选定调度方式后打开第二步配置弹窗
   *
   * @param value 调度方式
   */

  const openDispatchStep2 = useCallback((value: SchedulingMethod) => {
    setSchedulingMethod(value)
    setDispatchTitle(value === SCHEDULING_METHOD.assign ? "指派本公司司机" : "发布社会抢单")
    setVisible(false)
    setNextVisible(true)
  }, [])

  /**
   * 关闭调度配置弹窗并重置状态
   */

  const closeDispatchStep2 = useCallback(() => {
    setNextVisible(false)
    setDispatchOrderId(undefined)
    setSchedulingMethod("")
  }, [])

  /**
   * 从配置步返回调度方式选择
   */

  const backToDispatchStep1 = useCallback(() => {
    setNextVisible(false)
    setVisible(true)
  }, [])

  /**
   * 调度成功后关闭弹窗并刷新列表
   */

  const onDispatchSuccess = useCallback(() => {
    setNextVisible(false)
    setDispatchOrderId(undefined)
    setSchedulingMethod("")
    tableRef.current?.refresh()
  }, [])

  /**
   * 表格多选变更
   *
   * @param keys 选中行主键
   */

  const onSelectChange = useCallback((keys: Array<string | number>) => {
    setSelectedKeys(keys)
  }, [])

  /**
   * 表格扩展属性（布局、多选）
   *
   * @returns 传给 BasicTable 的 tableProps
   */

  const tableProps = useMemo(
    () => ({
      tableLayout: "fixed" as const,
      selectedRowKeys: selectedKeys,
      onSelectChange: (keys: Array<string | number | bigint>) => onSelectChange(keys as Array<string | number>),
    }),
    [onSelectChange, selectedKeys],
  )

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox
          ref={searchRef}
          formConfig={formConfig}
          fieldsPerRow={3}
          onSearch={handleSearch}
          formProps={{ labelWidth: 100 }}
        />
      </TableSection.Header>
      <TableSection.Content>
        <TableSection.ToolbarLeft>
          <BasicTab
            value={activeTab}
            list={tabList}
            ariaLabel="订单状态筛选"
            onChange={(value) => setActiveTab(`${value}`)}
          />
        </TableSection.ToolbarLeft>
        <TableSection.ToolbarRight>
          {permissions.includes("order:create") && (
            <Button theme="primary" icon={<AddIcon />} onClick={() => navigate("/order/create")}>
              新增
            </Button>
          )}
          {permissions.includes("order:delete") && (
            <Button theme="danger" variant="outline" icon={<DeleteIcon />}>
              删除
            </Button>
          )}
          {permissions.includes("order:export") && (
            <Button theme="warning" variant="outline" icon={<FileExportIcon />}>
              导出
            </Button>
          )}
        </TableSection.ToolbarRight>
        <BasicTable<OrderRow>
          ref={tableRef}
          rowKey="orderId"
          columns={columns}
          request={requestOrderPage}
          searchParams={buildSearchParams}
          tableProps={tableProps}
        />
        {visible && <DispatchMethod visible={visible} onCancel={closeDispatchStep1} onConfirm={openDispatchStep2} />}
        {nextVisible && schedulingMethod && (
          <DispatchSetup
            visible={nextVisible}
            orderId={dispatchOrderId}
            schedulingMethod={schedulingMethod}
            title={dispatchTitle}
            onCancel={closeDispatchStep2}
            onBack={backToDispatchStep1}
            onSuccess={onDispatchSuccess}
          />
        )}
        {waybillOrder?.orderId != null && (
          <RelatedWaybillsDialog
            orderId={waybillOrder.orderId}
            orderNo={waybillOrder.orderNo}
            onClose={() => setWaybillOrder(null)}
          />
        )}
      </TableSection.Content>
    </TableSection>
  )
}
