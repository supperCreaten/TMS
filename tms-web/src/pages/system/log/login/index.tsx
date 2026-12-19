import { useCallback, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Button, DateRangePicker, DialogPlugin, Select, Tag, type TableProps } from "tdesign-react"
import { getLoginLogDetail, deleteLoginLog, cleanLoginLog, getLoginLogList } from "@/api/loginLog"
import BasicTable, { TABLE_LAYOUT_AUTO, type BasicTableRef } from "@/components/BasicTable"
import InputText from "@/components/InputText"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { FormConfig, LoginLogDetail } from "@/interface"
import { getParams, showMessage } from "@/utils/methods"
import CleanLogButton from "../CleanLogButton"
import LogDetailDialog, { logStatusTag, type LogDetailField } from "../LogDetailDialog"
import { CLIENT_TYPE_OPTIONS, LOGIN_STATUS_OPTIONS, applyTimeRange, clientTypeLabel, parseUserAgent } from "../constants"

/**
 * 登录日志分页列表。User-Agent 只在点开详情时请求。
 *
 * @returns 登录日志页
 */
export default function LoginLogPage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<LoginLogDetail>>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const [detail, setDetail] = useState<{ visible: boolean; loading: boolean; row?: LoginLogDetail }>({
    visible: false,
    loading: false,
  })
  const permissions = useSelector((state: { user: { permissions: string[] } }) => state.user.permissions)

  /**
   * 登录日志搜索项。时间用起止字段，账号和 IP 走前缀匹配。
   *
   * @returns 搜索 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "用户账号",
        name: "userName",
        component: <InputText clearable placeholder="请输入用户账号" />,
      },
      {
        label: "登录地址",
        name: "ipaddr",
        component: <InputText clearable placeholder="请输入登录地址" />,
      },
      {
        label: "状态",
        name: "status",
        component: <Select clearable placeholder="登录状态" options={LOGIN_STATUS_OPTIONS} />,
      },
      {
        label: "客户端",
        name: "clientType",
        component: <Select clearable placeholder="客户端" options={CLIENT_TYPE_OPTIONS} />,
      },
      {
        label: "访问时间",
        name: "loginTimeRange",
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
   * 打开详情。列表行没有 userAgent，这里单独查一次。
   *
   * @param infoId 访问编号
   */
  const openDetail = useCallback(async (infoId?: string | number) => {
    if (infoId == null) return
    setDetail({ visible: true, loading: true })
    try {
      const row = await getLoginLogDetail({ infoId })
      setDetail({ visible: true, loading: false, row: row ?? undefined })
    } catch {
      setDetail({ visible: false, loading: false })
    }
  }, [])

  /**
   * 登录日志列。不展示 User-Agent，避免把长字段放进表格。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<LoginLogDetail>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      { title: "访问编号", colKey: "infoId", width: 100, align: "center", fixed: "left" },
      { title: "用户账号", colKey: "userName", align: "center", minWidth: 120, ellipsis: true },
      { title: "登录地址", colKey: "ipaddr", align: "center", minWidth: 140, ellipsis: true },
      { title: "登录地点", colKey: "loginLocation", align: "center", minWidth: 140, ellipsis: true },
      { title: "浏览器", colKey: "browser", align: "center", minWidth: 120, ellipsis: true },
      { title: "操作系统", colKey: "os", align: "center", minWidth: 120, ellipsis: true },
      {
        title: "客户端",
        colKey: "clientType",
        width: 100,
        align: "center",
        cell: ({ row }) => clientTypeLabel(row.clientType),
      },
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
      { title: "描述", colKey: "msg", align: "center", minWidth: 160, ellipsis: true },
      { title: "访问时间", colKey: "loginTime", align: "center", minWidth: 170, ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 140,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-1">
            {permissions.includes("system:loginLog:detail") && (
              <Button theme="primary" variant="text" onClick={() => void openDetail(row.infoId)}>
                详情
              </Button>
            )}
            {permissions.includes("system:loginLog:remove") && (
              <Button theme="danger" variant="text" onClick={() => handleDelete([row.infoId!], row.userName)}>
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
   * 组装分页条件，日期范围拆成 loginTimeStart / loginTimeEnd。
   *
   * @returns 接口查询参数
   */
  const buildSearchParams = () => {
    const raw = (searchRef.current?.getFieldsValue(true) ?? {}) as Record<string, unknown>
    const { loginTimeRange, ...rest } = raw
    const params = getParams(rest)
    applyTimeRange(params, loginTimeRange, "loginTimeStart", "loginTimeEnd")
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
   * 删除选中的登录日志。
   *
   * @param ids 访问编号
   * @param name 单条时展示的账号
   */
  const handleDelete = (ids: Array<string | number>, name?: string) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: name ? `是否确认删除账号「${name}」的这条登录日志？` : `是否确认删除选中的 ${ids.length} 条登录日志？`,
      onConfirm: async () => {
        try {
          await deleteLoginLog({ infoIds: ids })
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
    await cleanLoginLog(days ? { days } : undefined)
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
    const success = row?.status === 0 || row?.status === "0"
    const ua = parseUserAgent(row?.userAgent)
    return [
      { label: "访问编号", value: row?.infoId },
      { label: "用户账号", value: row?.userName },
      { label: "登录状态", content: row ? logStatusTag(success) : "-" },
      { label: "访问时间", value: row?.loginTime },
      { label: "登录地址", value: row?.ipaddr },
      { label: "登录地点", value: row?.loginLocation },
      { label: "客户端", value: clientTypeLabel(row?.clientType) },
      { label: "操作系统", value: row?.os },
      { label: "浏览器", value: row?.browser },
      { label: "浏览器版本", value: ua.version },
      { label: "系统版本", value: ua.platform },
      { label: "系统位数", value: ua.arch },
      { label: "浏览器内核", value: ua.engine },
      { label: "提示消息", value: row?.msg },
      { label: "User-Agent", value: row?.userAgent, block: true },
    ]
  }, [detail.row])

  const detailSummary = detail.row ? (
    <div className="mb-4 flex items-start justify-between gap-4 rounded border border-(--td-component-border) bg-(--td-bg-color-secondarycontainer) px-4 py-3">
      <div className="min-w-0">
        <div className="text-base font-medium">{detail.row.userName ?? "-"}</div>
        <div className="mt-1 text-sm text-(--td-text-color-secondary)">
          {[detail.row?.loginTime, detail.row?.ipaddr, detail.row?.loginLocation]
            .filter((part) => part != null && part !== "")
            .join(" · ") || "-"}
        </div>
      </div>
      {logStatusTag(detail.row.status === 0 || detail.row.status === "0")}
    </div>
  ) : null

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.ToolbarRight>
        {permissions.includes("system:loginLog:remove") && selectedKeys.length > 0 && (
          <Button theme="danger" variant="outline" onClick={() => handleDelete(selectedKeys)}>
            批量删除
          </Button>
        )}
        {permissions.includes("system:loginLog:remove") && <CleanLogButton onClean={handleClean} />}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<LoginLogDetail>
          ref={tableRef}
          rowKey="infoId"
          columns={columns}
          request={getLoginLogList}
          searchParams={buildSearchParams}
          tableProps={tableProps}
        />
        <LogDetailDialog
          visible={detail.visible}
          title="登录日志详情"
          loading={detail.loading}
          column={2}
          width={760}
          summary={detailSummary}
          fields={detailFields}
          onClose={() => setDetail({ visible: false, loading: false })}
        />
      </TableSection.Content>
    </TableSection>
  )
}
