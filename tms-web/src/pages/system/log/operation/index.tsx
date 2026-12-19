import { useCallback, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Button, DateRangePicker, DialogPlugin, Select, Tag, type TableProps } from "tdesign-react"
import { getOperLogDetail, deleteOperLog, cleanOperLog, getOperLogList } from "@/api/operLog"
import BasicTable, { TABLE_LAYOUT_AUTO, type BasicTableRef } from "@/components/BasicTable"
import InputText from "@/components/InputText"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { FormConfig, OperLogDetail } from "@/interface"
import { getParams, showMessage } from "@/utils/methods"
import CleanLogButton from "../CleanLogButton"
import LogDetailDialog, { logStatusTag, type LogDetailField } from "../LogDetailDialog"
import { BUSINESS_TYPE_OPTIONS, OPER_STATUS_OPTIONS, applyTimeRange, businessTypeLabel } from "../constants"

const OPERATOR_TYPE_LABEL: Record<string, string> = {
  "0": "其它",
  "1": "后台用户",
  "2": "手机端用户",
}

/**
 * 操作日志分页列表。请求参数、返回结果和变更明细只在详情接口返回。
 *
 * @returns 操作日志页
 */
export default function OperLogPage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<OperLogDetail>>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const [detail, setDetail] = useState<{ visible: boolean; loading: boolean; row?: OperLogDetail }>({
    visible: false,
    loading: false,
  })
  const permissions = useSelector((state: { user: { permissions: string[] } }) => state.user.permissions)

  /**
   * 操作日志搜索项。模块标题、操作人、IP 为前缀匹配。
   *
   * @returns 搜索 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "系统模块",
        name: "title",
        component: <InputText clearable placeholder="请输入系统模块" />,
      },
      {
        label: "操作人员",
        name: "operName",
        component: <InputText clearable placeholder="请输入操作人员" />,
      },
      {
        label: "操作类型",
        name: "businessType",
        component: <Select clearable placeholder="操作类型" options={BUSINESS_TYPE_OPTIONS} />,
      },
      {
        label: "状态",
        name: "status",
        component: <Select clearable placeholder="操作状态" options={OPER_STATUS_OPTIONS} />,
      },
      {
        label: "主机地址",
        name: "operIp",
        component: <InputText clearable placeholder="请输入主机地址" />,
      },
      {
        label: "操作时间",
        name: "operTimeRange",
        component: (
          <DateRangePicker
            clearable
            enableTimePicker
            valueType="YYYY-MM-DD HH:mm:ss"
            placeholder={["开始时间", "结束时间"]}
          />
        ),
      },
    ],
    [],
  )

  /**
   * 打开详情，补齐列表里没有的大字段。
   *
   * @param operId 日志主键
   */
  const openDetail = useCallback(async (operId?: string | number) => {
    if (operId == null) return
    setDetail({ visible: true, loading: true })
    try {
      const row = await getOperLogDetail({ operId })
      setDetail({ visible: true, loading: false, row: row ?? undefined })
    } catch {
      setDetail({ visible: false, loading: false })
    }
  }, [])

  /**
   * 操作日志列。方法名和参数留在详情里。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<OperLogDetail>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      { title: "日志编号", colKey: "operId", width: 100, align: "center", fixed: "left" },
      { title: "系统模块", colKey: "title", align: "center", minWidth: 120, ellipsis: true },
      {
        title: "操作类型",
        colKey: "businessType",
        width: 100,
        align: "center",
        cell: ({ row }) => businessTypeLabel(row.businessType),
      },
      { title: "请求方式", colKey: "requestMethod", width: 100, align: "center" },
      { title: "操作人员", colKey: "operName", align: "center", minWidth: 110, ellipsis: true },
      { title: "部门", colKey: "deptName", align: "center", minWidth: 120, ellipsis: true },
      { title: "主机", colKey: "operIp", align: "center", minWidth: 130, ellipsis: true },
      {
        title: "状态",
        colKey: "status",
        width: 88,
        align: "center",
        cell: ({ row }) =>
          row.status === 0 || row.status === "0" ? (
            <Tag theme="success" variant="light">
              成功
            </Tag>
          ) : (
            <Tag theme="danger" variant="light">
              失败
            </Tag>
          ),
      },
      {
        title: "耗时",
        colKey: "costTime",
        width: 100,
        align: "center",
        cell: ({ row }) => (row.costTime == null || row.costTime === "" ? "-" : `${row.costTime} ms`),
      },
      { title: "操作时间", colKey: "operTime", align: "center", minWidth: 170, ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 140,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-1">
            {permissions.includes("system:operLog:detail") && (
              <Button theme="primary" variant="text" onClick={() => void openDetail(row.operId)}>
                详情
              </Button>
            )}
            {permissions.includes("system:operLog:remove") && (
              <Button theme="danger" variant="text" onClick={() => handleDelete([row.operId!], row.title)}>
                删除
              </Button>
            )}
          </div>
        ),
      },
    ],
    [openDetail, permissions],
  )

  /**
   * 组装分页条件，日期范围拆成 operTimeStart / operTimeEnd。
   *
   * @returns 接口查询参数
   */
  const buildSearchParams = () => {
    const raw = (searchRef.current?.getFieldsValue(true) ?? {}) as Record<string, unknown>
    const { operTimeRange, ...rest } = raw
    const params = getParams(rest)
    applyTimeRange(params, operTimeRange, "operTimeStart", "operTimeEnd")
    return params
  }

  /**
   * 重新查询并清空勾选。
   */
  const handleSearch = () => {
    setSelectedKeys([])
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 删除选中的操作日志。
   *
   * @param ids 日志主键
   * @param name 单条时展示的模块名
   */
  const handleDelete = (ids: Array<string | number>, name?: string) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: name ? `是否确认删除「${name}」的这条操作日志？` : `是否确认删除选中的 ${ids.length} 条操作日志？`,
      onConfirm: async () => {
        try {
          await deleteOperLog({ operIds: ids })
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
   * 按天数清理，或在不传天数时清空全部。
   *
   * @param days 保留最近天数
   */
  const handleClean = async (days?: number) => {
    await cleanOperLog(days ? { days } : undefined)
    showMessage("清理成功", "success")
    setSelectedKeys([])
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  const onSelectChange = useCallback((keys: Array<string | number | bigint>) => {
    setSelectedKeys(keys as Array<string | number>)
  }, [])

  const tableProps = useMemo(
    () => ({
      ...TABLE_LAYOUT_AUTO,
      selectedRowKeys: selectedKeys,
      onSelectChange,
    }),
    [onSelectChange, selectedKeys],
  )

  const detailFields = useMemo<LogDetailField[]>(() => {
    const row = detail.row
    return [
      { label: "日志编号", value: row?.operId },
      { label: "系统模块", value: row?.title },
      { label: "操作类型", value: businessTypeLabel(row?.businessType) },
      { label: "请求方式", value: row?.requestMethod },
      { label: "操作类别", value: OPERATOR_TYPE_LABEL[`${row?.operatorType ?? ""}`] ?? "-" },
      { label: "操作人员", value: row?.operName },
      { label: "部门", value: row?.deptName },
      { label: "主机", value: row?.operIp },
      { label: "操作地点", value: row?.operLocation },
      { label: "操作状态", content: row ? logStatusTag(row.status === 0 || row.status === "0") : "-" },
      { label: "耗时", value: row?.costTime == null ? "-" : `${row.costTime} ms` },
      { label: "操作时间", value: row?.operTime },
      { label: "请求地址", value: row?.operUrl, block: true },
      { label: "方法名称", value: row?.method, block: true },
      { label: "请求参数", value: row?.operParam, block: true },
      { label: "返回结果", value: row?.jsonResult, block: true },
      { label: "字段变更", value: row?.changeDiff, block: true },
      { label: "错误信息", value: row?.errorMsg, block: true },
      { label: "User-Agent", value: row?.userAgent, block: true },
    ]
  }, [detail.row])

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.ToolbarRight>
        {permissions.includes("system:operLog:remove") && selectedKeys.length > 0 && (
          <Button theme="danger" variant="outline" onClick={() => handleDelete(selectedKeys)}>
            批量删除
          </Button>
        )}
        {permissions.includes("system:operLog:remove") && <CleanLogButton onClean={handleClean} />}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<OperLogDetail>
          ref={tableRef}
          rowKey="operId"
          columns={columns}
          request={getOperLogList}
          searchParams={buildSearchParams}
          tableProps={tableProps}
        />
        <LogDetailDialog
          visible={detail.visible}
          title="操作日志详情"
          loading={detail.loading}
          fields={detailFields}
          onClose={() => setDetail({ visible: false, loading: false })}
        />
      </TableSection.Content>
    </TableSection>
  )
}
