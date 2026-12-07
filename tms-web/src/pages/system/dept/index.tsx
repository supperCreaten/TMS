import { useCallback, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Button, DialogPlugin, Select, Tag, type TableProps } from "tdesign-react"
import { AddIcon } from "tdesign-icons-react"
import { deleteDept, getDepts } from "@/api/dept"
import BasicTable, { type BasicTableRef } from "@/components/BasicTable"
import MoreActions from "@/components/MoreActions"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { DeptDialogState, DeptRow, FormConfig } from "@/interface"
import { useOrgTypeSearch } from "@/hooks/use-org-type-search"
import { companyTypeLabel, isPlatformOperator } from "@/utils/org"
import { selectUserScope } from "@/store/modules/user"
import { getParams, showMessage } from "@/utils/methods"
import { markLazyChildren } from "@/utils/tree/lazy"
import InputText from "@/components/InputText"
import AddDept from "./components/AddDept"

type DeptTableRow = DeptRow & {
  parentId?: string | number
  leader?: string
  phone?: string
  email?: string
  createBy?: string
  hasChildren?: boolean
}

/**
 * 搜索场景下就地规范化部门树节点 ID 与 children，避免深拷贝。
 *
 * @param list 接口部门树
 * @returns 规范化后的树行
 */
function normalizeDeptTree(list: DeptTableRow[] = []): DeptTableRow[] {
  for (const item of list) {
    item.deptId = String(item.deptId) as DeptTableRow["deptId"]
    item.parentId = item.parentId != null ? (String(item.parentId) as DeptTableRow["parentId"]) : undefined
    if (Array.isArray(item.children) && item.children.length) {
      normalizeDeptTree(item.children)
    } else {
      item.children = undefined
    }
  }
  return list
}

/**
 * 表格树懒加载行：有子级时 children 为 true 占位。
 *
 * @param list 接口部门列表
 * @returns 懒加载表格行
 */
function toLazyDeptTableRows(list: DeptTableRow[] = []): DeptTableRow[] {
  return markLazyChildren(list as Array<Record<string, unknown>>, { idKey: "deptId" }) as unknown as DeptTableRow[]
}

/**
 * 部门管理树形列表页（搜索全树 / 默认根级懒加载）。
 *
 * @returns 部门管理页 JSX
 */
export default function DeptPage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<DeptTableRow>>(null)
  const loadingChildrenRef = useRef<Set<string>>(new Set())
  const [dialog, setDialog] = useState<DeptDialogState>({ visible: false, title: "" })
  const { permissions, companyType, companyId } = useSelector(selectUserScope)
  const platform = isPlatformOperator(companyType)
  const orgSearch = useOrgTypeSearch(platform, companyId, searchRef)
  const mergeOrg = orgSearch.merge

  /**
   * 顶部搜索表单配置（部门名、状态及组织范围）。
   *
   * @returns 搜索区 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(() => {
    const baseFormConfig = [
      {
        label: "部门名称",
        name: "deptName",
        component: <InputText clearable placeholder="请输入部门名称" />,
      },
      {
        label: "状态",
        name: "status",
        component: (
          <Select
            clearable
            placeholder="部门状态"
            options={[
              { label: "正常", value: "0" },
              { label: "停用", value: "1" },
            ]}
          />
        ),
      },
    ]
    return [...baseFormConfig, ...orgSearch.fields]
  }, [orgSearch.fields])

  /**
   * 部门树表列定义（含平台组织列与行操作）。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<DeptTableRow>["columns"]>(
    () => [
      {
        title: "部门名称",
        colKey: "deptName",
        minWidth: 220,
        ellipsis: true,
      },
      ...(platform
        ? [
            {
              title: "组织类型",
              colKey: "companyType",
              width: 110,
              align: "center" as const,
              cell: ({ row }: { row: DeptTableRow }) => companyTypeLabel(String(row.companyType ?? "")),
            },
            {
              title: "公司",
              colKey: "companyName",
              minWidth: 160,
              ellipsis: true,
              cell: ({ row }: { row: DeptTableRow }) => (row.companyName ? String(row.companyName) : "-"),
            },
          ]
        : []),
      {
        title: "排序",
        colKey: "orderNum",
        width: 80,
        align: "center",
      },
      {
        title: "状态",
        colKey: "status",
        width: 88,
        align: "center",
        cell: ({ row }) =>
          String(row.status) === "0" ? (
            <Tag theme="primary" variant="light">
              正常
            </Tag>
          ) : (
            <Tag variant="light">停用</Tag>
          ),
      },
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
                visible: permissions.includes("system:dept:edit"),
                onClick: () => setDialog({ visible: true, title: "修改部门", deptId: String(row.deptId) }),
              },
              {
                key: "add",
                label: "新增",
                visible: permissions.includes("system:dept:add"),
                onClick: () =>
                  setDialog({
                    visible: true,
                    title: "添加部门",
                    parentId: String(row.deptId),
                    parentName: row.deptName,
                  }),
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("system:dept:delete"),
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
   * 搜索并刷新部门树表（清空已加载子节点缓存）。
   */
  const handleSearch = () => {
    loadingChildrenRef.current.clear()
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 确认后删除单个部门并刷新列表。
   *
   * @param row 待删除部门行
   */
  const handleDelete = (row: DeptTableRow) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: `是否确认删除名称为「${row.deptName}」的数据项？`,
      onConfirm: async () => {
        try {
          await deleteDept({ deptId: row.deptId })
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
   * 展开树行时懒加载子部门并 append 到表格。
   *
   * @param row 当前展开的行
   */
  const loadChildDepts = useCallback(async (row: DeptTableRow) => {
    const key = String(row.deptId)
    if ((row.children as unknown) !== true || loadingChildrenRef.current.has(key)) return
    loadingChildrenRef.current.add(key)
    try {
      const search = mergeOrg(getParams(searchRef.current?.getFieldsValue(true) ?? {}))
      const data = await getDepts({
        ...search,
        lazy: true,
        parentId: row.deptId,
      })
      const children = toLazyDeptTableRows(Array.isArray(data) ? (data as DeptTableRow[]) : [])
      tableRef.current?.getTable()?.appendTo(row.deptId, children as never)
    } finally {
      loadingChildrenRef.current.delete(key)
    }
  }, [mergeOrg])

  /**
   * 部门表格树形展示配置。
   *
   * @returns TDesign Table tree 配置
   */
  const deptTreeConfig = useMemo(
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
   * 部门表格 props（树配置与展开懒加载）。
   *
   * @returns 传入 BasicTable 的 tableProps
   */
  const tableProps = useMemo(
    () => ({
      tableLayout: "auto" as const,
      tree: deptTreeConfig,
      onTreeExpandChange: ({ row }: { row: DeptTableRow }) => {
        void loadChildDepts(row)
      },
    }),
    [deptTreeConfig, loadChildDepts],
  )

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
        {permissions.includes("system:dept:add") && (
          <Button theme="primary" icon={<AddIcon />} onClick={() => setDialog({ visible: true, title: "添加部门" })}>
            新增
          </Button>
        )}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<DeptTableRow>
          ref={tableRef}
          rowKey="deptId"
          columns={columns}
          showPagination={false}
          request={async (params) => {
            const keyword = String(params.deptName ?? "").trim()
            if (keyword) {
              const data = await getDepts(params)
              const rows = normalizeDeptTree(Array.isArray(data) ? (data as DeptTableRow[]) : [])
              return { rows, total: rows.length }
            }
            const data = await getDepts({ ...params, lazy: true, parentId: 0 })
            const rows = toLazyDeptTableRows(Array.isArray(data) ? (data as DeptTableRow[]) : [])
            return { rows, total: rows.length }
          }}
          searchParams={() => orgSearch.merge(getParams(searchRef.current?.getFieldsValue(true) ?? {}))}
          tableProps={tableProps}
        />
        {dialog.visible && (
          <AddDept
            visible={dialog.visible}
            title={dialog.title}
            deptId={dialog.deptId}
            parentId={dialog.parentId}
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
