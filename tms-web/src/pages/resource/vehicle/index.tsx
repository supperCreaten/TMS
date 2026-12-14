import { useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { AddIcon, FileExportIcon, FileImportIcon } from "tdesign-icons-react"
import { Button, DateRangePicker, DialogPlugin, Select, type TableProps } from "tdesign-react"
import { carrierPageQuery } from "@/api/carrier"
import {
  deleteVehicle,
  exportVehicle,
  vehiclePageQuery,
  downloadVehicleImportTemplate,
  importVehicle,
} from "@/api/vehicle"
import BasicTable, { TABLE_LAYOUT_FIXED, type BasicTableRef } from "@/components/BasicTable"
import ImportDialog from "@/components/ImportDialog"
import MoreActions from "@/components/MoreActions"
import PaginationSelect from "@/components/PaginationSelect"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { FormConfig, VehicleDetailDialogState, VehicleDialogState, VehicleRow } from "@/interface"
import { showMessage } from "@/utils/methods"
import { VEHICLE_TYPE_OPTIONS, buildCreateTimeSearchParams, downloadBlob } from "../constants"
import AddVehicle from "./components/AddVehicle"
import VehicleDetailDialog from "./components/VehicleDetailDialog"
import TableLink from "@/components/TableLink"

const ACTION_BTN_STYLE = { padding: "0 4px" }
const ACTION_BTN_PROPS = { size: "small" as const, style: ACTION_BTN_STYLE }

/**
 * 车辆管理列表（详情、增删、导入导出）
 */
export default function ResourceVehicle() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<VehicleRow>>(null)
  const [dialog, setDialog] = useState<VehicleDialogState>({ visible: false, title: "" })
  const [detailDialog, setDetailDialog] = useState<VehicleDetailDialogState>({ visible: false })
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
        label: "车辆类型",
        name: "vehicleType",
        component: <Select clearable options={VEHICLE_TYPE_OPTIONS} placeholder="全部" />,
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

  const columns = useMemo<TableProps<VehicleRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "车辆号码",
        colKey: "plateNo",
        width: 130,
        align: "center",
        ellipsis: true,
        cell({ row }) {
          if (!row?.plateNo) return ""
          return (
            <TableLink onClick={() => setDetailDialog({ visible: true, vehicleId: row.vehicleId })}>
              {row?.plateNo}
            </TableLink>
          )
        },
      },
      { title: "司机姓名", colKey: "driverName", width: 120, align: "center", ellipsis: true },
      { title: "车辆类型", colKey: "vehicleType", width: 120, align: "center", ellipsis: true },
      { title: "车长", colKey: "vehicleLength", width: 100, align: "center" },
      { title: "核定载客", colKey: "ratedPassengers", width: 100, align: "center" },
      { title: "核载体积", colKey: "ratedVolume", width: 100, align: "center" },
      { title: "核载重量", colKey: "ratedWeight", width: 100, align: "center" },
      { title: "公司名称", colKey: "companyName", width: 180, align: "center", ellipsis: true },
      { title: "车辆状态", colKey: "statusText", width: 130, align: "center", ellipsis: true },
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
                key: "edit",
                label: "修改",
                visible: permissions.includes("resource:vehicle:edit"),
                onClick: () => setDialog({ visible: true, title: "修改车辆", vehicleId: row.vehicleId }),
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("resource:vehicle:delete"),
                onClick: () => handleDelete([row.vehicleId], row.plateNo),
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
      body: name ? `是否确认删除车辆「${name}」？` : `是否确认删除选中的 ${ids.length} 辆车？`,
      onConfirm: async () => {
        try {
          await deleteVehicle(ids)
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
      const blob = await exportVehicle(buildSearchParams())
      downloadBlob(blob, "车辆数据.xlsx")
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
        {permissions.includes("resource:vehicle:add") && (
          <Button theme="primary" icon={<AddIcon />} onClick={() => setDialog({ visible: true, title: "新增车辆" })}>
            新增
          </Button>
        )}
        {permissions.includes("resource:vehicle:import") && (
          <Button variant="outline" icon={<FileImportIcon />} onClick={() => setImportVisible(true)}>
            导入
          </Button>
        )}
        {permissions.includes("resource:vehicle:export") && (
          <Button variant="outline" icon={<FileExportIcon />} onClick={() => void handleExport()}>
            导出
          </Button>
        )}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<VehicleRow>
          ref={tableRef}
          rowKey="vehicleId"
          columns={columns}
          request={vehiclePageQuery}
          searchParams={buildSearchParams}
          tableProps={TABLE_LAYOUT_FIXED}
        />
        {dialog.visible ? (
          <AddVehicle
            visible={dialog.visible}
            title={dialog.title}
            vehicleId={dialog.vehicleId}
            onClose={(submitted) => {
              setDialog({ visible: false, title: "" })
              if (submitted) void tableRef.current?.refresh()
            }}
          />
        ) : null}
        {detailDialog.visible && detailDialog.vehicleId != null ? (
          <VehicleDetailDialog
            visible={detailDialog.visible}
            vehicleId={detailDialog.vehicleId}
            onClose={() => setDetailDialog({ visible: false })}
          />
        ) : null}
        {importVisible ? (
          <ImportDialog
            visible={importVisible}
            title="导入车辆"
            templateFileName="车辆导入模板.xlsx"
            downloadTemplate={() => downloadVehicleImportTemplate()}
            importFile={(formData) => importVehicle(formData)}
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
