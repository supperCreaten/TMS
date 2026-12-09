import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { useNavigate } from "react-router-dom"
import { FileExportIcon } from "tdesign-icons-react"
import { Button, DateRangePicker, DialogPlugin, Tag, type TableProps } from "tdesign-react"
import { getTabulationDetail, deleteTabulation, exportTabulation, tabulationPageQuery } from "@/api/tabulation"
import BasicTable, { TABLE_LAYOUT_FIXED, type BasicTableRef } from "@/components/BasicTable"
import BasicTab from "@/components/BasicTab"
import InputText from "@/components/InputText"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableLink from "@/components/TableLink"
import TableSection from "@/components/TableSection"
import type { FormConfig, TabulationRow } from "@/interface"
import { getParams, showMessage } from "@/utils/methods"
import { TABULATION_STATUS_TABS, downloadBlob, getTabulationStatusTagTheme } from "./constants"

function isSameTotalInfo(a: Record<string, string>, b: Record<string, string>) {
  const keysA = Object.keys(a)
  const keysB = Object.keys(b)
  if (keysA.length !== keysB.length) return false
  return keysA.every((key) => a[key] === b[key])
}

/**
 * 运单列表（查询、导出、删除）
 */
export default function TabulationList() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<TabulationRow>>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const [totalInfo, setTotalInfo] = useState<Record<string, string>>({})
  const [activeTab, setActiveTab] = useState<string>("all")
  const skipStatusRefreshRef = useRef(true)
  const navigate = useNavigate()
  const permissions = useSelector((state: { user: { permissions: string[] } }) => state.user.permissions)

  /** 状态筛选变化后重查列表（跳过首屏，避免与表格 autoRequest 重复） */
  useEffect(() => {
    if (skipStatusRefreshRef.current) {
      skipStatusRefreshRef.current = false
      return
    }
    void tableRef.current?.refresh({ resetCurrent: true })
  }, [activeTab])

  /**
   * 搜索区表单项配置
   *
   * @returns 查询表单字段列表
   */

  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "运单号",
        name: "waybillNo",
        component: <InputText clearable placeholder="请输入运单号" />,
      },
      {
        label: "订单号",
        name: "orderNo",
        component: <InputText clearable placeholder="请输入订单号" />,
      },
      {
        label: "车牌号",
        name: "plateNo",
        component: <InputText clearable placeholder="请输入车牌号" />,
      },
      {
        label: "司机姓名",
        name: "driverName",
        component: <InputText clearable placeholder="请输入司机姓名" />,
      },
      {
        label: "创建日期",
        name: "createTimeRange",
        component: <DateRangePicker clearable placeholder={["开始日期", "结束日期"]} />,
      },
    ],
    [],
  )

  /**
   * 列表表格列配置
   *
   * @returns 表格 columns
   */

  const columns = useMemo<TableProps<TabulationRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "运单号",
        colKey: "waybillNo",
        width: 160,
        align: "center",
        fixed: "left",
        ellipsis: true,
        cell: ({ row }) =>
          row.waybillNo ? (
            <TableLink
              onClick={async () => {
                // try {
                //   const detail = await getTabulationDetail(row.waybillId)
                //   showMessage(`运单 ${detail?.waybillNo || row.waybillNo}`, "info")
                // } catch {
                //   /* 请求层已提示 */
                // }
                
              }}
            >
              {row.waybillNo}
            </TableLink>
          ) : (
            "-"
          ),
      },
      {
        title: "订单号",
        colKey: "orderNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell: ({ row }) =>
          row.orderNo && row.orderId ? (
            <TableLink onClick={() => navigate(`/order/detail/?orderId=${row.orderId}`)}>{row.orderNo}</TableLink>
          ) : (
            row.orderNo ?? "-"
          ),
      },
      {
        title: "运单状态",
        colKey: "waybillStatus",
        width: 110,
        align: "center",
        cell: ({ row }) => (
          <Tag theme={getTabulationStatusTagTheme(row.waybillStatus)} variant="light">
            {row.waybillStatusText ?? row.waybillStatus ?? "-"}
          </Tag>
        ),
      },
      {
        title: "货物名称",
        colKey: "cargoName",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      {
        title: "货物类型",
        colKey: "cargoType",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      {
        title: "货物数量",
        colKey: "cargoQuantity",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      {
        title: "货物重量(kg)",
        colKey: "cargoWeight",
        width: 130,
        align: "center",
        ellipsis: true,
      },
      {
        title: "司机",
        colKey: "driverName",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      {
        title: "司机电话",
        colKey: "driverPhone",
        width: 130,
        align: "center",
        ellipsis: true,
      },
      {
        title: "车牌号",
        colKey: "plateNo",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      {
        title: "实际发货",
        colKey: "actualShipTime",
        width: 170,
        align: "center",
        ellipsis: true,
      },
      {
        title: "实际收货",
        colKey: "actualReceiveTime",
        width: 170,
        align: "center",
        ellipsis: true,
      },
      {
        title: "创建时间",
        colKey: "createTime",
        width: 170,
        align: "center",
        ellipsis: true,
      },
      {
        title: "操作",
        colKey: "operation",
        width: 140,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {permissions.includes("waybill:tabulation:detail") && (
              <Button
                theme="primary"
                variant="text"
                onClick={async () => {
                  try {
                    const detail = await getTabulationDetail(row.waybillId)
                    showMessage(`运单 ${detail?.waybillNo ?? row.waybillNo ?? ""}`, "info")
                  } catch {
                    /* 请求层已提示 */
                  }
                }}
              >
                详情
              </Button>
            )}
            {permissions.includes("waybill:tabulation:delete") && (
              <Button theme="danger" variant="text" onClick={() => handleDelete([row.waybillId], row.waybillNo)}>
                关闭
              </Button>
            )}
          </div>
        ),
      },
    ],
    [navigate, permissions],
  )

  const tabList = useMemo(
    () =>
      TABULATION_STATUS_TABS.map((tab) => ({
        value: tab.value,
        label: `${tab.label} (${totalInfo[tab.value] || 0})`,
      })),
    [totalInfo],
  )

  const requestTabulationPage = useCallback(async (params: Record<string, unknown>) => {
    const data = await tabulationPageQuery<TabulationRow>(params)
    const nextInfo = data?.totalInfo ?? {}
    setTotalInfo((prev) => (isSameTotalInfo(prev, nextInfo) ? prev : nextInfo))
    return data
  }, [])

  /**
   * 从搜索表单组装分页查询参数
   *
   * @returns 接口查询参数
   */

  const buildSearchParams = useCallback(() => {
    const raw = (searchRef.current?.getFieldsValue(true) ?? {}) as Record<string, unknown>
    const { createTimeRange, ...rest } = raw
    const params = getParams(rest)
    if (Array.isArray(createTimeRange) && createTimeRange[0] && createTimeRange[1]) {
      params.beginCreateTime = createTimeRange[0]
      params.endCreateTime = createTimeRange[1]
    }
    params.waybillStatus = ""
    if (activeTab !== "all") {
      params.waybillStatus = activeTab
    }
    return params
  }, [activeTab])

  /**
   * 触发列表重新查询（重置到第一页）
   */

  const handleSearch = () => {
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 确认后删除一条或多条记录并刷新列表
   *
   * @param ids 主键列表
   * @param name 单条删除时的展示名称
   */

  const handleDelete = (ids: Array<string | number>, name?: string) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: name ? `是否确认删除运单「${name}」？` : `是否确认删除选中的 ${ids.length} 条运单？`,
      onConfirm: async () => {
        try {
          await deleteTabulation(ids)
          showMessage("删除成功", "success")
          dialogInstance.hide?.()
          setSelectedKeys([])
          void tableRef.current?.refresh()
        } catch {
          /* 请求层已提示 */
        }
      },
      onClose: () => dialogInstance.hide?.(),
    })
  }

  /**
   * 按当前筛选条件导出 Excel
   */

  const handleExport = async () => {
    try {
      const blob = await exportTabulation(buildSearchParams())
      downloadBlob(blob, "运单数据.xlsx")
      showMessage("导出成功", "success")
    } catch {
      /* 请求层已提示 */
    }
  }

  /**
   * 表格多选变更
   *
   * @param keys 选中行主键
   */

  const onSelectChange = useCallback((keys: Array<string | number | bigint>) => {
    setSelectedKeys(keys as Array<string | number>)
  }, [])

  /**
   * 表格扩展属性（布局、多选）
   *
   * @returns 传给 BasicTable 的 tableProps
   */

  const tableProps = useMemo(
    () => ({
      ...TABLE_LAYOUT_FIXED,
      selectedRowKeys: selectedKeys,
      onSelectChange,
    }),
    [onSelectChange, selectedKeys],
  )

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.Content>
        <TableSection.ToolbarLeft>
          <BasicTab
            value={activeTab}
            list={tabList}
            ariaLabel="运单状态筛选"
            onChange={(value) => setActiveTab(String(value))}
          />
        </TableSection.ToolbarLeft>
        <TableSection.ToolbarRight>
          {permissions.includes("waybill:tabulation:delete") && selectedKeys.length > 0 && (
            <Button theme="danger" variant="outline" onClick={() => handleDelete(selectedKeys)}>
              批量删除
            </Button>
          )}
          {permissions.includes("waybill:tabulation:export") && (
            <Button variant="outline" icon={<FileExportIcon />} onClick={() => void handleExport()}>
              导出
            </Button>
          )}
        </TableSection.ToolbarRight>
        <BasicTable<TabulationRow>
          ref={tableRef}
          rowKey="waybillId"
          columns={columns}
          request={requestTabulationPage}
          searchParams={buildSearchParams}
          tableProps={tableProps}
        />
      </TableSection.Content>
    </TableSection>
  )
}
