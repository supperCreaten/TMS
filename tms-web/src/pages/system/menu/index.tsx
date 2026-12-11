import { useCallback, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Button, DialogPlugin, Select, Tag, type TableProps } from "tdesign-react"
import { AddIcon } from "tdesign-icons-react"
import { deleteMenu, getMenus } from "@/api/menu"
import BasicTable, { type BasicTableRef } from "@/components/BasicTable"
import MoreActions from "@/components/MoreActions"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { FormConfig, MenuDialogState, MenuRow } from "@/interface"
import { getParams, showMessage } from "@/utils/methods"
import { markLazyChildren } from "@/utils/tree/lazy"
import InputText from "@/components/InputText"
import AddMenu from "./components/AddMenu"
import { renderMenuIcon } from "./components/renderMenuIcon"
import { MENU_TYPE_LABEL } from "./constants"

type MenuTableRow = MenuRow & {
  icon?: string
  perms?: string
  createBy?: string
  updateBy?: string
  updateTime?: string
  hasChildren?: boolean
}

/**
 * 搜索场景下就地规范化菜单树 menuId 与 children。
 *
 * @param list 接口菜单树
 * @returns 规范化后的树行
 */
function normalizeMenuTree(list: MenuTableRow[] = []): MenuTableRow[] {
  for (const item of list) {
    item.menuId = `${item.menuId}` as MenuTableRow["menuId"]
    if (Array.isArray(item.children) && item.children.length) {
      normalizeMenuTree(item.children)
    } else {
      item.children = undefined
    }
  }
  return list
}

/**
 * 菜单表格懒加载行转换。
 *
 * @param list 接口菜单列表
 * @returns 懒加载表格行
 */
function toLazyMenuRows(list: MenuTableRow[] = []): MenuTableRow[] {
  return markLazyChildren(list as Array<Record<string, unknown>>, { idKey: "menuId" }) as unknown as MenuTableRow[]
}

/**
 * 菜单管理树形列表页。
 *
 * @returns 菜单管理页 JSX
 */
export default function MenuPage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<MenuTableRow>>(null)
  const loadingChildrenRef = useRef<Set<string>>(new Set())
  const [dialog, setDialog] = useState<MenuDialogState>({ visible: false, title: "" })
  const permissions = useSelector((state: { user: { permissions: string[] } }) => state.user.permissions)

  /**
   * 菜单搜索区表单配置（名称、状态）。
   *
   * @returns 搜索 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "菜单名称",
        name: "menuName",
        component: <InputText clearable placeholder="请输入菜单名称" />,
      },
      {
        label: "状态",
        name: "status",
        component: (
          <Select
            clearable
            placeholder="菜单状态"
            options={[
              { label: "正常", value: "0" },
              { label: "停用", value: "1" },
            ]}
          />
        ),
      },
    ],
    [],
  )

  /**
   * 菜单树表列定义与行内操作。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<MenuTableRow>["columns"]>(
    () => [
      {
        title: "菜单名称",
        colKey: "menuName",
        minWidth: 220,
        ellipsis: true,
      },
      {
        title: "图标",
        colKey: "icon",
        width: 72,
        align: "center",
        cell: ({ row }) => renderMenuIcon(row.icon),
      },
      {
        title: "排序",
        colKey: "orderNum",
        width: 72,
        align: "center",
      },
      {
        title: "权限标识",
        colKey: "perms",
        minWidth: 140,
        align: "center",
        ellipsis: true,
        cell: ({ row }) => row.perms ?? "—",
      },
      {
        title: "按钮标识",
        colKey: "btnKey",
        minWidth: 110,
        align: "center",
        ellipsis: true,
        cell: ({ row }) =>
          `${row.menuType}` === "2" ? row.btnKey || row.path || "—" : "—",
      },
      {
        title: "类型",
        colKey: "menuType",
        width: 88,
        align: "center",
        cell: ({ row }) => (row?.menuType && MENU_TYPE_LABEL[row.menuType]) || "—",
      },
      {
        title: "状态",
        colKey: "status",
        width: 88,
        align: "center",
        cell: ({ row }) =>
          row.status === 0 || row.status === "0" ? (
            <Tag theme="primary" variant="light">
              正常
            </Tag>
          ) : (
            <Tag variant="light">停用</Tag>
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
                visible: permissions.includes("system:menu:edit"),
                onClick: () =>
                  setDialog({ visible: true, title: "修改菜单", menuId: `${row.menuId}` }),
              },
              {
                key: "add",
                label: "新增",
                visible: permissions.includes("system:menu:add"),
                onClick: () =>
                  setDialog({
                    visible: true,
                    title: "新增菜单",
                    menuId: `${row.menuId}`,
                    parentName: row.menuName,
                  }),
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("system:menu:delete"),
                onClick: () => handleDelete(row),
              },
            ]}
          />
        ),
      },
    ],
    [permissions],
  )

  /**
   * 按搜索条件刷新菜单树表。
   */
  const handleSearch = () => {
    loadingChildrenRef.current.clear()
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 确认后删除菜单节点。
   *
   * @param row 待删除菜单行
   */
  const handleDelete = (row: MenuTableRow) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: `是否确认删除名称为「${row.menuName}」的数据项？`,
      onConfirm: async () => {
        try {
          await deleteMenu({ menuId: row.menuId })
          showMessage("删除成功", "success")
          dialogInstance.hide?.()
          loadingChildrenRef.current.clear()
          void tableRef.current?.refresh()
        } catch {
          /* 请求层已提示 */
        }
      },
      onClose: () => dialogInstance.hide?.(),
    })
  }

  /**
   * 展开行时懒加载子菜单。
   *
   * @param row 当前展开行
   */
  const loadChildMenus = useCallback(async (row: MenuTableRow) => {
    const key = `${row.menuId}`
    if ((row.children as unknown) !== true || loadingChildrenRef.current.has(key)) return
    loadingChildrenRef.current.add(key)
    try {
      const search = getParams(searchRef.current?.getFieldsValue(true) ?? {})
      const data = await getMenus({
        ...search,
        lazy: true,
        parentId: row.menuId,
      })
      const children = toLazyMenuRows(Array.isArray(data) ? (data as MenuTableRow[]) : [])
      tableRef.current?.getTable()?.appendTo(row.menuId, children as never)
    } finally {
      loadingChildrenRef.current.delete(key)
    }
  }, [])

  /**
   * 菜单表格树展示配置。
   *
   * @returns Table tree 配置
   */
  const menuTreeConfig = useMemo(
    () => ({
      childrenKey: "children",
      treeNodeColumnIndex: 0,
      indent: 24,
      expandTreeNodeOnClick: true,
      defaultExpandAll: false,
    }),
    [],
  )

  /**
   * 菜单表格 props（树与展开加载）。
   *
   * @returns tableProps
   */
  const tableProps = useMemo(
    () => ({
      tableLayout: "auto" as const,
      tree: menuTreeConfig,
      onTreeExpandChange: ({ row }: { row: MenuTableRow }) => {
        void loadChildMenus(row)
      },
    }),
    [loadChildMenus, menuTreeConfig],
  )

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.ToolbarRight>
        {permissions.includes("system:menu:add") && (
          <Button
            theme="primary"
            icon={<AddIcon />}
            onClick={() => {
              setDialog({ visible: true, title: "新增菜单" })
            }}
          >
            新增
          </Button>
        )}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<MenuTableRow>
          ref={tableRef}
          rowKey="menuId"
          columns={columns}
          showPagination={false}
          request={async (params) => {
            const keyword = `${params.menuName ?? ""}`.trim()
            if (keyword) {
              const data = await getMenus(params)
              const rows = normalizeMenuTree(Array.isArray(data) ? (data as MenuTableRow[]) : [])
              return { rows, total: rows.length }
            }
            const data = await getMenus({ ...params, lazy: true, parentId: 0 })
            const rows = toLazyMenuRows(Array.isArray(data) ? (data as MenuTableRow[]) : [])
            return { rows, total: rows.length }
          }}
          searchParams={() => getParams(searchRef.current?.getFieldsValue(true) ?? {})}
          tableProps={tableProps}
        />
        {dialog.visible && (
          <AddMenu
            visible={dialog.visible}
            title={dialog.title}
            menuId={dialog.menuId}
            parentName={dialog.parentName}
            onClose={(submitted) => {
              setDialog({ visible: false, title: "" })
              if (submitted) {
                loadingChildrenRef.current.clear()
                void tableRef.current?.refresh()
              }
            }}
          />
        )}
      </TableSection.Content>
    </TableSection>
  )
}
