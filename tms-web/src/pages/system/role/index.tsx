import { useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Button, DialogPlugin, Select, Switch, type TableProps } from "tdesign-react"
import { UserAddIcon } from "tdesign-icons-react"
import { updateRoleStatus, deleteRole, getRoleList } from "@/api/role"
import BasicTable, { TABLE_LAYOUT_AUTO, type BasicTableRef } from "@/components/BasicTable"
import MoreActions from "@/components/MoreActions"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { FormConfig, RoleAuthDialogState, RoleDialogState, RoleRow } from "@/interface"
import { useOrgTypeSearch } from "@/hooks/use-org-type-search"
import { isPlatformOperator, companyTypeLabel } from "@/utils/org"
import { selectUserScope } from "@/store/modules/user"
import { getParams, showMessage } from "@/utils/methods"
import InputText from "@/components/InputText"
import AddRole from "./components/AddRole"
import AuthUser from "./components/AuthUser"

type RoleTableRow = RoleRow & {
  roleCode?: string
  userCount?: number
  createBy?: string
}

/**
 * 角色管理分页列表页。
 *
 * @returns 角色管理页 JSX
 */
export default function RolePage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<RoleTableRow>>(null)
  const [roleDialog, setRoleDialog] = useState<RoleDialogState>({ visible: false, title: "" })
  const [authDialog, setAuthDialog] = useState<RoleAuthDialogState>({ visible: false })
  const { permissions, companyType, companyId } = useSelector(selectUserScope)
  const platform = isPlatformOperator(companyType)
  const orgSearch = useOrgTypeSearch(platform, companyId, searchRef)

  /**
   * 角色搜索表单配置。
   *
   * @returns 搜索 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "角色编码",
        name: "roleCode",
        component: <InputText clearable placeholder="请输入角色编码" />,
      },
      {
        label: "角色名称",
        name: "roleName",
        component: <InputText clearable placeholder="请输入角色名称" />,
      },
      {
        label: "角色状态",
        name: "status",
        component: (
          <Select
            clearable
            placeholder="请选择状态"
            options={[
              { label: "启用", value: "0" },
              { label: "禁用", value: "1" },
            ]}
          />
        ),
      },
      ...orgSearch.fields,
    ],
    [orgSearch.fields],
  )

  /**
   * 角色列表列（含状态开关与分配用户）。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<RoleTableRow>["columns"]>(
    () => [
      {
        title: "角色编码",
        colKey: "roleCode",
        width: 140,
        align: "center",
        fixed: "left",
        ellipsis: true,
        cell: ({ row }) => row.roleCode || "-",
      },
      {
        title: "角色名称",
        colKey: "roleName",
        align: "center",
        minWidth: 140,
        ellipsis: true,
      },
      ...(platform
        ? [
            {
              title: "组织类型",
              colKey: "companyType",
              align: "center" as const,
              width: 110,
              cell: ({ row }: { row: RoleTableRow }) => companyTypeLabel(String(row.companyType ?? "")),
            },
            {
              title: "公司",
              colKey: "companyName",
              align: "center" as const,
              minWidth: 160,
              ellipsis: true,
              cell: ({ row }: { row: RoleTableRow }) => (row.companyName ? String(row.companyName) : "-"),
            },
          ]
        : []),
      {
        title: "权限字符",
        colKey: "roleKey",
        align: "center",
        minWidth: 140,
        ellipsis: true,
        cell: ({ row }) => row.roleKey || "-",
      },
      {
        title: "关联用户数",
        colKey: "userCount",
        width: 110,
        align: "center",
        cell: ({ row }) => row.userCount ?? 0,
      },
      {
        title: "状态",
        colKey: "status",
        width: 100,
        align: "center",
        cell: ({ row }) => (
          <Switch
            value={String(row.status) === "0"}
            onChange={async (checked) => {
              try {
                await updateRoleStatus({ roleId: row.roleId, status: checked ? "0" : "1" })
                showMessage("修改状态成功", "success")
                void tableRef.current?.refresh()
              } catch {
                /* 请求层已提示 */
              }
            }}
          />
        ),
      },
      { title: "创建人", colKey: "createBy", align: "center", minWidth: 100, ellipsis: true },
      { title: "创建时间", colKey: "createTime", align: "center", minWidth: 170, ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 180,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <MoreActions
            items={[
              {
                key: "edit",
                label: "修改",
                visible: permissions.includes("system:role:edit"),
                onClick: () => setRoleDialog({ visible: true, title: "修改角色", roleId: String(row.roleId) }),
              },
              {
                key: "authUser",
                label: "分配用户",
                visible: permissions.includes("system:role:authUser"),
                onClick: () =>
                  setAuthDialog({
                    visible: true,
                    roleId: String(row.roleId),
                    roleName: row.roleName,
                  }),
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("system:role:delete"),
                onClick: () => handleDelete(row),
              },
            ]}
          />
        ),
      },
    ],
    [permissions, platform],
  )

  /**
   * 刷新角色列表。
   */
  const handleSearch = () => {
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 确认后删除角色。
   *
   * @param row 待删除角色行
   */
  const handleDelete = (row: RoleTableRow) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: `确定删除角色「${row.roleName}」吗？`,
      onConfirm: async () => {
        try {
          await deleteRole({ roleId: row.roleId })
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

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox
          ref={searchRef}
          formConfig={formConfig}
          formProps={{ onValuesChange: orgSearch.onValuesChange }}
          onReset={orgSearch.reset}
          onSearch={handleSearch}
        />
      </TableSection.Header>
      <TableSection.ToolbarRight>
        {permissions.includes("system:role:add") && (
          <Button
            theme="primary"
            icon={<UserAddIcon />}
            onClick={() => setRoleDialog({ visible: true, title: "新增角色" })}
          >
            新增
          </Button>
        )}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<RoleTableRow>
          ref={tableRef}
          rowKey="roleId"
          columns={columns}
          request={getRoleList}
          searchParams={() => orgSearch.merge(getParams(searchRef.current?.getFieldsValue(true) ?? {}))}
          tableProps={TABLE_LAYOUT_AUTO}
        />
        {roleDialog.visible && (
          <AddRole
            visible={roleDialog.visible}
            title={roleDialog.title}
            roleId={roleDialog.roleId}
            onClose={(submitted) => {
              setRoleDialog({ visible: false, title: "" })
              if (submitted) void tableRef.current?.refresh()
            }}
          />
        )}
        {authDialog.visible && (
          <AuthUser
            visible={authDialog.visible}
            roleId={authDialog.roleId}
            roleName={authDialog.roleName}
            onClose={() => setAuthDialog({ visible: false })}
          />
        )}
      </TableSection.Content>
    </TableSection>
  )
}
