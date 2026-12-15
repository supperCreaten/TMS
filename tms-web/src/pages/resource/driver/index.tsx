import { useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { AddIcon, FileExportIcon, FileImportIcon } from "tdesign-icons-react"
import { Button, DateRangePicker, DialogPlugin, Select, Tag, type TableProps } from "tdesign-react"
import { carrierPageQuery } from "@/api/carrier"
import { deleteDriver, exportDriver, driverPageQuery, downloadDriverImportTemplate, importDriver } from "@/api/driver"
import BasicTable, { TABLE_LAYOUT_FIXED, type BasicTableRef } from "@/components/BasicTable"
import ImportDialog from "@/components/ImportDialog"
import MoreActions from "@/components/MoreActions"
import PaginationSelect from "@/components/PaginationSelect"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type {
  DriverAuditDialogState,
  DriverDetailDialogState,
  DriverDialogState,
  DriverRow,
  FormConfig,
} from "@/interface"
import { showMessage } from "@/utils/methods"
import {
  DRIVER_CERT_STATUS_OPTIONS,
  DRIVER_STATUS_OPTIONS,
  DRIVER_TYPE_OPTIONS,
  LICENSE_TYPE_OPTIONS,
  buildCreateTimeSearchParams,
  downloadBlob,
  getDriverCertStatusTagTheme,
  getDriverStatusTagTheme,
} from "../constants"
import AddDriver from "./components/AddDriver"
import DriverAuditDialog from "./components/DriverAuditDialog"
import DriverDetailDialog from "./components/DriverDetailDialog"
import TableLink from "@/components/TableLink"

const ACTION_BTN_STYLE = { padding: "0 4px" }
const ACTION_BTN_PROPS = { size: "small" as const, style: ACTION_BTN_STYLE }

/**
 * 司机管理列表（详情、增删、导入导出）
 */
export default function ResourceDriver() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<DriverRow>>(null)
  const [dialog, setDialog] = useState<DriverDialogState>({ visible: false, title: "" })
  const [detailDialog, setDetailDialog] = useState<DriverDetailDialogState>({ visible: false })
  const [auditDialog, setAuditDialog] = useState<DriverAuditDialogState>({ visible: false })
  const [importVisible, setImportVisible] = useState(false)
  const permissions = useSelector((state: { user: { permissions: string[] } }) => state.user.permissions)

  /**
   * 搜索区表单项配置
   *
   * @returns 查询表单字段列表
   */

  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "驾照类型",
        name: "licenseType",
        component: <Select clearable options={LICENSE_TYPE_OPTIONS} placeholder="全部" />,
      },
      {
        label: "司机类型",
        name: "driverType",
        component: <Select clearable options={DRIVER_TYPE_OPTIONS} placeholder="全部" />,
      },
      {
        label: "认证状态",
        name: "certStatus",
        component: <Select clearable options={DRIVER_CERT_STATUS_OPTIONS} placeholder="全部" />,
      },
      {
        label: "司机状态",
        name: "status",
        component: <Select clearable options={DRIVER_STATUS_OPTIONS} placeholder="全部" />,
      },
      {
        label: "公司名称",
        name: "companyId",
        component: (
          <PaginationSelect
            request={(params) =>
              carrierPageQuery<{ carrierId: string | number; carrierName?: string }>({
                ...params,
                status: "0",
              })
            }
            labelKey="carrierName"
            valueKey="carrierId"
            idKey="carrierId"
            placeholder="全部"
            getTextFieldValue={(value) => {
              searchRef.current?.setFieldsValue({ companyId: value ?? undefined })
            }}
          />
        ),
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

  const columns = useMemo<TableProps<DriverRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "司机编号",
        colKey: "driverNo",
        width: 150,
        align: "center",
        ellipsis: true,
        cell({ row }) {
          if (!row?.driverNo) return ""
          return (
            <TableLink onClick={() => setDetailDialog({ visible: true, driverId: row?.driverId })}>
              {row?.driverNo}
            </TableLink>
          )
        },
      },
      {
        title: "司机姓名",
        colKey: "driverName",
        width: 120,
        align: "center",
        ellipsis: true,
      },
      {
        title: "认证状态",
        colKey: "certStatus",
        width: 100,
        align: "center",
        cell: ({ row }) => (
          <Tag theme={getDriverCertStatusTagTheme(row.certStatus)} variant="light">
            {row.certStatusText ??
              DRIVER_CERT_STATUS_OPTIONS.find((item) => item.value === row.certStatus)?.label ??
              "-"}
          </Tag>
        ),
      },
      { title: "手机号码", colKey: "phone", width: 130, align: "center" },
      {
        title: "性别",
        colKey: "gender",
        width: 80,
        align: "center",
        cell: ({ row }) =>
          row.gender === "1" ? (
            <span style={{ color: "#E37318" }}>女</span>
          ) : (
            <span className="text-(--td-brand-color)">男</span>
          ),
      },
      { title: "年龄", colKey: "age", width: 80, align: "center" },
      { title: "驾照类型", colKey: "licenseType", width: 100, align: "center" },
      { title: "驾龄", colKey: "drivingYears", width: 80, align: "center" },
      { title: "家庭住址", colKey: "address", width: 220, align: "center", ellipsis: true },
      { title: "公司名称", colKey: "companyName", width: 180, align: "center", ellipsis: true },
      {
        title: "司机类型",
        colKey: "driverType",
        width: 100,
        align: "center",
        cell: ({ row }) => (row.driverType === "social" ? "社会" : row.driverType === "company" ? "公司" : "-"),
      },

      {
        title: "司机状态",
        colKey: "status",
        width: 90,
        align: "center",
        cell: ({ row }) => (
          <Tag theme={getDriverStatusTagTheme(row.status)} variant="light">
            {row.statusText ??
              DRIVER_STATUS_OPTIONS.find(
                (item) => item.value === row.status || `${item.value}` === `${row.status ?? ""}`,
              )?.label ??
              "-"}
          </Tag>
        ),
      },
      { title: "创建时间", colKey: "createTime", width: 170, align: "center", ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 120,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <MoreActions
            actionButtonProps={ACTION_BTN_PROPS}
            moreButtonProps={ACTION_BTN_PROPS}
            items={[
              {
                key: "audit",
                label: "审核",
                visible: permissions.includes("resource:driver:edit") && row?.certStatus === "pending",
                onClick: () => setAuditDialog({ visible: true, driverId: row.driverId }),
              },
              {
                key: "edit",
                label: "修改",
                visible: permissions.includes("resource:driver:edit") && row?.certStatus === "none",
                onClick: () => setDialog({ visible: true, title: "修改司机", driverId: row.driverId }),
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("resource:driver:delete"),
                onClick: () => handleDelete([row.driverId], row.driverName),
              },
            ]}
          />
        ),
      },
    ],
    [permissions],
  )

  /**
   * 从搜索表单组装分页查询参数
   *
   * @returns 接口查询参数
   */

  const buildSearchParams = () =>
    buildCreateTimeSearchParams((searchRef.current?.getFieldsValue(true) ?? {}) as Record<string, unknown>)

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
      body: name ? `是否确认删除司机「${name}」？` : `是否确认删除选中的 ${ids.length} 个司机？`,
      onConfirm: async () => {
        try {
          await deleteDriver(ids)
          showMessage("删除成功", "success")
          dialogInstance.hide?.()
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
      const blob = await exportDriver(buildSearchParams())
      downloadBlob(blob, "司机数据.xlsx")
      showMessage("导出成功", "success")
    } catch {
      /* 请求层已提示 */
    }
  }

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.ToolbarRight>
        {permissions.includes("resource:driver:add") && (
          <Button theme="primary" icon={<AddIcon />} onClick={() => setDialog({ visible: true, title: "新增司机" })}>
            新增
          </Button>
        )}
        {permissions.includes("resource:driver:import") && (
          <Button variant="outline" icon={<FileImportIcon />} onClick={() => setImportVisible(true)}>
            导入
          </Button>
        )}
        {permissions.includes("resource:driver:export") && (
          <Button variant="outline" icon={<FileExportIcon />} onClick={() => void handleExport()}>
            导出
          </Button>
        )}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<DriverRow>
          ref={tableRef}
          rowKey="driverId"
          columns={columns}
          request={driverPageQuery}
          searchParams={buildSearchParams}
          tableProps={TABLE_LAYOUT_FIXED}
        />
        {dialog.visible ? (
          <AddDriver
            visible={dialog.visible}
            title={dialog.title}
            driverId={dialog.driverId}
            onClose={(submitted) => {
              setDialog({ visible: false, title: "" })
              if (submitted) void tableRef.current?.refresh()
            }}
          />
        ) : null}
        {detailDialog.visible && detailDialog.driverId != null ? (
          <DriverDetailDialog
            visible={detailDialog.visible}
            driverId={detailDialog.driverId}
            onClose={(changed) => {
              setDetailDialog({ visible: false })
              if (changed) void tableRef.current?.refresh()
            }}
          />
        ) : null}
        {auditDialog.visible && auditDialog.driverId != null ? (
          <DriverAuditDialog
            visible={auditDialog.visible}
            driverId={auditDialog.driverId}
            onClose={(changed) => {
              setAuditDialog({ visible: false })
              if (changed) void tableRef.current?.refresh()
            }}
          />
        ) : null}
        {importVisible ? (
          <ImportDialog
            visible={importVisible}
            title="导入司机"
            templateFileName="司机导入模板.xlsx"
            downloadTemplate={() => downloadDriverImportTemplate()}
            importFile={(formData) => importDriver(formData)}
            onClose={(imported) => {
              setImportVisible(false)
              if (imported) void tableRef.current?.refresh()
            }}
          />
        ) : null}
      </TableSection.Content>
    </TableSection>
  )
}
