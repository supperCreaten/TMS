import BasicTable, { BasicTableRef } from "@/components/BasicTable"
import TableSection from "@/components/TableSection"
import SearchBox, { SearchBoxRef } from "@/components/SearchBox"
import MoreActions from "@/components/MoreActions"
import InputText from "@/components/InputText"
import { useCallback, useMemo, useRef, useState } from "react"
import { AddIcon, DeleteIcon, FileExportIcon } from "tdesign-icons-react"
import { Button, DateRangePicker, MessagePlugin, Tag, type TableProps } from "tdesign-react"
import type { FormConfig, OrderRow, OrderTakeResult } from "@/interface"
import api from "@/api"
import { getParams } from "@/utils/methods"
import DispatchMethod from "./dispatch/method"
import { useNavigate } from "react-router-dom"
import { getOrderStatusTagTheme } from "./constants"
import { useSelector } from "react-redux"
import { selectUserScope } from "@/store/modules/user"
import DispatchSetup from "./dispatch/setup"
import { SCHEDULING_METHOD, type SchedulingMethod } from "./dispatch/constants"

const ORDER_ACTION_BTN_STYLE = { padding: "0 4px" }
const ORDER_ACTION_BTN_PROPS = { size: "small" as const, style: ORDER_ACTION_BTN_STYLE }

function notifyTakeResult(res: OrderTakeResult | void, fallback: string) {
  const message = res?.message?.trim() || fallback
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

export default function order() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<OrderRow>>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const [visible, setVisible] = useState(false)
  const [nextVisible, setNextVisible] = useState(false)
  const [dispatchOrderId, setDispatchOrderId] = useState<string | number>()
  const [schedulingMethod, setSchedulingMethod] = useState<SchedulingMethod | "">("")
  const [dispatchTitle, setDispatchTitle] = useState("")
  const navigate = useNavigate()
  const { permissions } = useSelector(selectUserScope)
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
  const columns = useMemo<TableProps<OrderRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "订单编号",
        colKey: "orderNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => (
          <Button
            theme="primary"
            variant="text"
            style={{ padding: 0 }}
            onClick={() => {
              navigate(`/order/detail/?orderId=${row?.orderId}`)
            }}
          >
            {row.orderNo || "-"}
          </Button>
        ),
      },
      {
        title: "关联运单号",
        colKey: "waybillNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) =>
          row.waybillNo ? (
            <Button theme="primary" variant="text" style={{ padding: 0 }}>
              {row.waybillNo}
            </Button>
          ) : (
            "-"
          ),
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
            {row?.orderStatusText || "-"}
          </Tag>
        ),
      },
      {
        title: "发货信息",
        colKey: "senderInfo",
        width: 180,
        ellipsis: true,
        cell: ({ row }) => [row.senderName, row.senderPhone, row.senderAddress].filter(Boolean).join(" / ") || "-",
      },
      {
        title: "收货信息",
        colKey: "receiverInfo",
        width: 180,
        ellipsis: true,
        cell: ({ row }) =>
          [row.receiverName, row.receiverPhone, row.receiverAddress].filter(Boolean).join(" / ") || "-",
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
        cell: ({ row }) => row.transportTypeText || row.transportType || "-",
      },
      { title: "货物数量", colKey: "totalQuantity", width: 100, align: "center" },
      { title: "总重量(kg)", colKey: "totalWeight", width: 100, align: "center" },
      {
        title: "订单来源",
        colKey: "orderSourceText",
        width: 110,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => row.orderSourceText || row.orderSource || "-",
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
                // visible:
                //   permissions.includes("order:edit") &&
                //   row?.orderStatus === "pending_accept" &&
                //   PLATFORM === userInfo?.companyType,
                visible: permissions.includes("order:edit") && row?.orderStatus === "pending_accept",
                onClick: () => {
                  navigate(`/order/edit/?orderId=${row?.orderId}`)
                },
              },
              {
                key: "takeOrder",
                label: "接单",
                visible: permissions.includes("order:take") && row?.orderStatus === "pending_accept",
                onClick: async () => {
                  const res = await api.takeOrder("take", [row?.orderId])
                  notifyTakeResult(res, "接单成功")
                  tableRef.current?.refresh()
                },
              },
              {
                key: "cancelTakeOrder",
                label: "取消接单",
                visible: row?.orderStatus === "accepted",
                onClick: async () => {
                  const res = await api.takeOrder("cancel", [row?.orderId])
                  notifyTakeResult(res, "取消接单成功")
                  tableRef.current?.refresh()
                },
              },
              {
                key: "schedule",
                label: "调度",
                visible: row?.orderStatus === "accepted",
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
                visible: permissions.includes("order:delete") && row?.orderStatus === "pending_accept",
                onClick: async () => {
                  await api.deleteOrder([row?.orderId])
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
  const buildSearchParams = () => {
    const raw = searchRef.current?.getFieldsValue(true) ?? {}
    const { orderTimeRange, ...rest } = raw as Record<string, unknown>
    const params = getParams(rest)
    if (Array.isArray(orderTimeRange) && orderTimeRange[0] && orderTimeRange[1]) {
      params.beginOrderTime = orderTimeRange[0]
      params.endOrderTime = orderTimeRange[1]
    }
    return params
  }
  const handleSearch = () => {
    tableRef.current?.refresh({ resetCurrent: true })
  }

  const closeDispatchStep1 = useCallback(() => {
    setVisible(false)
    setDispatchOrderId(undefined)
  }, [])

  const openDispatchStep2 = useCallback((value: SchedulingMethod) => {
    setSchedulingMethod(value)
    setDispatchTitle(value === SCHEDULING_METHOD.assign ? "指派本公司司机" : "发布社会抢单")
    setVisible(false)
    setNextVisible(true)
  }, [])

  const closeDispatchStep2 = useCallback(() => {
    setNextVisible(false)
    setDispatchOrderId(undefined)
    setSchedulingMethod("")
  }, [])

  const backToDispatchStep1 = useCallback(() => {
    setNextVisible(false)
    setVisible(true)
  }, [])

  const onDispatchSuccess = useCallback(() => {
    setNextVisible(false)
    setDispatchOrderId(undefined)
    setSchedulingMethod("")
    tableRef.current?.refresh()
  }, [])

  const onSelectChange = useCallback((keys: Array<string | number>) => {
    setSelectedKeys(keys)
  }, [])

  const tableProps = useMemo(
    () => ({
      tableLayout: "fixed" as const,
      selectedRowKeys: selectedKeys,
      onSelectChange: (keys: Array<string | number | bigint>) =>
        onSelectChange(keys as Array<string | number>),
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
          request={api.orderPageQuery}
          searchParams={buildSearchParams}
          tableProps={tableProps}
        />
        {visible && (
          <DispatchMethod visible={visible} onCancel={closeDispatchStep1} onConfirm={openDispatchStep2} />
        )}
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
      </TableSection.Content>
    </TableSection>
  )
}
