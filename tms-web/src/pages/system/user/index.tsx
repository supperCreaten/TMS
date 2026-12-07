import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react"
import { useSelector } from "react-redux"
import {
  Button,
  Card,
  Col,
  DialogPlugin,
  Row,
  Switch,
  Tree,
  type TableProps,
  type TreeProps,
} from "tdesign-react"
import { AddIcon, DeleteIcon, FileExportIcon } from "tdesign-icons-react"
import { getDepts } from "@/api/dept"
import { deleteUser, updateUserStatus, getUserList } from "@/api/user"
import BasicTable, { type BasicTableRef } from "@/components/BasicTable"
import MoreActions from "@/components/MoreActions"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { DeptTreeNode, FormConfig, UserPageState, UserRow } from "@/interface"
import { selectUserScope } from "@/store/modules/user"
import { useOrgTypeSearch } from "@/hooks/use-org-type-search"
import { getParams, showMessage } from "@/utils/methods"
import { markLazyChildren } from "@/utils/tree/lazy"
import InputText from "@/components/InputText"
import AddUser from "./components/AddUser"
import AuthRole from "./components/AuthRole"
import ResetPwd from "./components/ResetPwd"
import { isPlatformOperator } from "@/utils/org"

const initialUserPageState: UserPageState = {
  deptKeyword: "",
  deptTree: [],
  selectedDeptId: undefined,
  selectedKeys: [],
  userDialog: { visible: false, title: "" },
  authDialog: { visible: false },
  resetPwdDialog: { visible: false },
}

/**
 * 用户页局部状态合并 reducer。
 *
 * @param state 当前状态
 * @param patch 待合并的字段片段
 * @returns 新状态
 */
function userPageReducer(state: UserPageState, patch: Partial<UserPageState>): UserPageState {
  return { ...state, ...patch }
}

/**
 * 就地规范化 API 返回树节点 ID 与 children，避免搜索场景深拷贝。
 *
 * @param list 接口返回的部门树列表
 * @returns 规范化后的部门树
 */
function normalizeDeptTree(list: Array<Record<string, unknown>> = []): DeptTreeNode[] {
  for (const item of list) {
    item.deptId = String(item.deptId)
    item.deptName = String(item.deptName ?? "")
    if (Array.isArray(item.children) && item.children.length) {
      normalizeDeptTree(item.children as Array<Record<string, unknown>>)
    } else {
      item.children = undefined
    }
  }
  return list as unknown as DeptTreeNode[]
}

/**
 * 收集搜索树中需默认展开的节点（有子级的祖先），避免 expandAll。
 *
 * @param nodes 搜索得到的部门树
 * @returns 应展开的 deptId 列表
 */
function collectDeptExpandKeys(nodes: DeptTreeNode[] = []): string[] {
  const keys: string[] = []
  const walk = (list: DeptTreeNode[]) => {
    for (const node of list) {
      const children = Array.isArray(node.children) ? node.children : undefined
      if (children?.length) {
        keys.push(String(node.deptId))
        walk(children)
      }
    }
  }
  walk(nodes)
  return keys
}

/**
 * 将部门列表转为 Tree 懒加载节点形态。
 *
 * @param list 接口部门行
 * @returns 带 children 占位标记的树节点
 */
function toLazyDeptNodes(list: Array<Record<string, unknown>> = []): DeptTreeNode[] {
  return markLazyChildren(list, { idKey: "deptId" }).map((item) => ({
    ...item,
    deptName: String(item.deptName ?? ""),
  })) as DeptTreeNode[]
}

/**
 * 按父节点懒加载子部门列表。
 *
 * @param parentId 父部门 ID
 * @param org 组织范围查询参数
 * @returns 懒加载树节点数组
 */
async function loadDeptChildren(parentId: string | number, org: Record<string, unknown> = {}) {
  const data = await getDepts({ lazy: true, parentId, status: "0", ...org })
  return toLazyDeptNodes(Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [])
}

/**
 * 用户管理列表页：左侧部门树筛选，右侧用户表格与弹窗操作。
 *
 * @returns 用户管理页 JSX
 */
export default function UserPage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<UserRow>>(null)
  const [state, dispatch] = useReducer(userPageReducer, initialUserPageState)
  const { deptKeyword, deptTree, selectedDeptId, selectedKeys, userDialog, authDialog, resetPwdDialog } = state
  const { permissions, companyType, companyId } = useSelector(selectUserScope)
  const platform = isPlatformOperator(companyType)
  /**
   * 首屏部门数据就绪后再挂载 Tree，避免 TDesign Tree 未 mount 完时异步 setState。
   */
  const [deptTreeReady, setDeptTreeReady] = useState(false)
  const [deptExpandedKeys, setDeptExpandedKeys] = useState<NonNullable<TreeProps["expanded"]>>([])
  const selectedDeptIdRef = useRef<string | null>(null)
  const selectedDeptNameRef = useRef<string | undefined>(undefined)
  selectedDeptIdRef.current = selectedDeptId ?? null

  const orgSearch = useOrgTypeSearch(platform, companyId, searchRef)
  const { scope } = orgSearch

  /**
   * 部门 Tree 字段映射键名。
   *
   * @returns TDesign Tree keys 配置
   */
  const treeKeys = useMemo(() => ({ label: "deptName", value: "deptId", children: "children" }), [])
  const isDeptSearch = Boolean(deptKeyword.trim())

  /**
   * 按关键词加载完整树或根级懒加载树，并更新展开键。
   *
   * @param keyword 部门名称搜索关键字
   */
  const loadDeptTree = useCallback(async (keyword = "") => {
    const text = keyword.trim()
    const org = scope(getParams(searchRef.current?.getFieldsValue(true) ?? {}))
    try {
      if (text) {
        const data = await getDepts({ status: "0", deptName: text, ...org })
        const tree = normalizeDeptTree(Array.isArray(data) ? (data as Array<Record<string, unknown>>) : [])
        dispatch({ deptTree: tree })
        setDeptExpandedKeys(collectDeptExpandKeys(tree))
        return
      }
      setDeptExpandedKeys([])
      dispatch({ deptTree: await loadDeptChildren(0, org) })
    } finally {
      setDeptTreeReady(true)
    }
  }, [scope])

  /**
   * 部门树节点异步展开时加载子节点。
   *
   * @param node 当前展开的 Tree 节点
   * @returns 子节点数据
   */
  const onTreeLoad = useCallback<NonNullable<TreeProps["load"]>>(async (node) => {
    const org = scope(getParams(searchRef.current?.getFieldsValue(true) ?? {}))
    return loadDeptChildren(node.value as string | number, org)
  }, [scope])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadDeptTree(deptKeyword)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [deptKeyword, loadDeptTree])

  /**
   * 用户表格多选行变化时同步 selectedKeys。
   *
   * @param keys 当前选中的 rowKey 列表
   */
  const onUserSelectChange = useCallback((keys: Array<string | number | bigint>) => {
    dispatch({ selectedKeys: keys as Array<string | number> })
  }, [])

  /**
   * 用户表格受控多选与布局相关 props。
   *
   * @returns 传入 BasicTable 的 tableProps 片段
   */
  const userTableProps = useMemo(
    () => ({
      tableLayout: "fixed" as const,
      selectedRowKeys: selectedKeys,
      onSelectChange: onUserSelectChange,
    }),
    [onUserSelectChange, selectedKeys],
  )

  /**
   * 顶部搜索区表单项（账号、昵称、手机及组织范围字段）。
   *
   * @returns 搜索表单配置
   */
  const formConfig = useMemo<FormConfig[]>(() => {
    const baseFormConfig = [
      {
        label: "账号",
        name: "account",
        component: <InputText clearable placeholder="请输入账号" />,
      },
      {
        label: "昵称",
        name: "nickName",
        component: <InputText clearable placeholder="请输入昵称" />,
      },
      {
        label: "手机号码",
        name: "phone",
        component: <InputText clearable placeholder="请输入手机号码" />,
      },
    ]
    return [...baseFormConfig, ...orgSearch.fields]
  }, [orgSearch.fields])

  /**
   * 按当前搜索条件刷新用户列表（重置到第一页）。
   */
  const handleSearch = () => {
    tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 打开新增/编辑用户弹窗，新增时带入左侧选中部门。
   *
   * @param userId 编辑时传入用户 ID，省略为新增
   */
  const openAdd = useCallback(
    (userId?: string) => {
      dispatch({
        userDialog: {
          visible: true,
          title: userId ? "修改用户" : "新增用户",
          userId,
          defaultDeptId: userId ? undefined : selectedDeptId,
          defaultDeptName: userId ? undefined : selectedDeptNameRef.current,
        },
      })
    },
    [selectedDeptId],
  )

  /**
   * 确认后批量删除用户并刷新表格。
   *
   * @param rows 待删除的用户行
   */
  const handleDelete = useCallback((rows: UserRow[]) => {
    if (!rows.length) {
      showMessage("请选择要删除的用户", "warning")
      return
    }
    const names = rows.map((item) => item.nickName || item.userName || item.userId).join("、")
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: `是否确认删除用户「${names}」？`,
      onConfirm: async () => {
        try {
          for (const row of rows) {
            await deleteUser({ userId: row.userId })
          }
          showMessage("删除成功", "success")
          dialogInstance.hide?.()
          dispatch({ selectedKeys: [] })
          void tableRef.current?.refresh()
        } catch {
          /* 请求层已提示 */
        }
      },
      onClose: () => dialogInstance.hide?.(),
    })
  }, [])

  /**
   * 工具栏删除：将当前表格多选行交给 handleDelete。
   */
  const handleToolbarDelete = () => {
    const rows = selectedKeys.map((id) => ({ userId: id })) as UserRow[]
    handleDelete(rows)
  }

  /**
   * 用户列表列定义（含状态开关与行内操作）。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<UserRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      {
        title: "用户编号",
        colKey: "userId",
        width: 100,
        align: "center",
        fixed: "left",
        ellipsis: true,
      },
      {
        title: "账号",
        colKey: "userName",
        align: "center",
        minWidth: 120,
        ellipsis: true,
        cell: ({ row }) => row.userName || row.account || "-",
      },
      {
        title: "昵称",
        colKey: "nickName",
        align: "center",
        minWidth: 120,
        ellipsis: true,
      },
      {
        title: "组织类型",
        colKey: "companyType",
        align: "center" as const,
        width: 110,
        cell: ({ row }: { row: UserRow }) =>
          row.companyType === "customer" ? "客户" : row.companyType === "carrier" ? "承运商" : "平台内部",
      },
      {
        title: "公司",
        colKey: "companyName",
        align: "center" as const,
        minWidth: 160,
        ellipsis: true,
        cell: ({ row }: { row: UserRow }) => row.companyName || "-",
      },
      {
        title: "部门",
        colKey: "deptName",
        align: "center",
        minWidth: 140,
        ellipsis: true,
        cell: ({ row }) => row.deptName || "-",
      },
      {
        title: "岗位",
        colKey: "postName",
        align: "center",
        minWidth: 120,
        ellipsis: true,
        cell: ({ row }) => row.postName || "-",
      },
      {
        title: "手机号码",
        colKey: "phone",
        align: "center",
        minWidth: 130,
        ellipsis: true,
        cell: ({ row }) => row.phone || "-",
      },
      {
        title: "启用状态",
        colKey: "status",
        width: 100,
        align: "center",
        cell: ({ row }) => (
          <Switch
            value={String(row.status) === "0"}
            onChange={async (checked) => {
              try {
                await updateUserStatus({ userId: row.userId, status: checked ? "0" : "1" })
                showMessage("修改状态成功", "success")
                void tableRef.current?.refresh()
              } catch {
                /* 请求层已提示 */
              }
            }}
          />
        ),
      },
      {
        title: "创建时间",
        colKey: "createTime",
        align: "center",
        minWidth: 170,
        ellipsis: true,
      },
      {
        title: "操作",
        colKey: "operation",
        width: 200,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <MoreActions
            items={[
              {
                key: "edit",
                label: "修改",
                visible: permissions.includes("system:user:edit"),
                onClick: () => openAdd(String(row.userId)),
              },
              {
                key: "delete",
                label: "删除",
                theme: "danger",
                visible: permissions.includes("system:user:delete"),
                onClick: () => handleDelete([row]),
              },
              {
                key: "resetPwd",
                label: "重置密码",
                visible: permissions.includes("system:user:resetPwd"),
                onClick: () =>
                  dispatch({
                    resetPwdDialog: {
                      visible: true,
                      userId: String(row.userId),
                      userName: row.nickName,
                      account: row.userName || row.account,
                    },
                  }),
              },
              {
                key: "authRole",
                label: "分配角色",
                visible: permissions.includes("system:user:authRole"),
                onClick: () =>
                  dispatch({
                    authDialog: {
                      visible: true,
                      userId: String(row.userId),
                      userName: row.nickName || row.userName,
                    },
                  }),
              },
            ]}
          />
        ),
      },
    ],
    [openAdd, handleDelete, permissions],
  )

  /**
   * 选中部门树节点后按部门筛选用户列表。
   *
   * @param _value 激活的节点值
   * @param context Tree 激活上下文（含节点数据）
   */
  const onTreeActive: TreeProps["onActive"] = (_value, context) => {
    const data = context?.node?.data as { deptId?: string | number; deptName?: string } | undefined
    const raw = context?.node?.value ?? data?.deptId
    if (raw == null || raw === "") return
    const next = String(raw)
    if (next === selectedDeptIdRef.current) return
    selectedDeptIdRef.current = next
    selectedDeptNameRef.current = data?.deptName || (context?.node?.label != null ? String(context.node.label) : undefined)
    dispatch({ selectedDeptId: next })
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox
          ref={searchRef}
          formConfig={formConfig}
          fieldsPerRow={3}
          formProps={{ onValuesChange: orgSearch.onValuesChange }}
          onReset={orgSearch.reset}
          onSearch={handleSearch}
        />
      </TableSection.Header>

      <TableSection.ToolbarRight>
        {permissions.includes("system:user:add") && (
          <Button theme="primary" icon={<AddIcon />} onClick={() => openAdd()}>
            新增
          </Button>
        )}
        {permissions.includes("system:user:delete") && (
          <Button theme="danger" variant="outline" icon={<DeleteIcon />} onClick={handleToolbarDelete}>
            删除
          </Button>
        )}
        {permissions.includes("system:user:export") && (
          <Button theme="warning" variant="outline" icon={<FileExportIcon />}>
            导出
          </Button>
        )}
      </TableSection.ToolbarRight>

      <TableSection.Content>
        <Row gutter={12} align="stretch" className="h-full min-h-0" style={{ height: "100%", margin: 0 }}>
          <Col span={3} className="h-full min-h-0" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <Card
              bordered
              title="部门"
              className="box-border flex h-full min-h-0 flex-1 flex-col overflow-hidden"
              style={{ height: "100%" }}
              bodyClassName="box-border flex min-h-0 flex-1 flex-col overflow-hidden p-3"
            >
              <InputText
                clearable
                className="mb-3 shrink-0"
                placeholder="请输入部门名称"
                value={deptKeyword}
                onChange={(value) => dispatch({ deptKeyword: String(value ?? "") })}
              />
              <div className="min-h-0 flex-1 overflow-auto">
                {deptTreeReady ? (
                  <Tree
                    key={isDeptSearch ? "dept-search" : "dept-lazy"}
                    data={deptTree}
                    keys={treeKeys}
                    activable
                    hover
                    expanded={isDeptSearch ? deptExpandedKeys : undefined}
                    onExpand={isDeptSearch ? (value) => setDeptExpandedKeys(value) : undefined}
                    load={isDeptSearch ? undefined : onTreeLoad}
                    actived={selectedDeptId ? [selectedDeptId] : []}
                    onActive={onTreeActive}
                  />
                ) : null}
              </div>
            </Card>
          </Col>

          <Col span={9} className="h-full min-h-0" style={{ height: "100%", display: "flex", flexDirection: "column" }}>
            <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
              <BasicTable<UserRow>
                ref={tableRef}
                rowKey="userId"
                columns={columns}
                request={getUserList}
                searchParams={() => ({
                  ...orgSearch.merge(getParams(searchRef.current?.getFieldsValue(true) ?? {})),
                  ...(selectedDeptIdRef.current ? { deptId: selectedDeptIdRef.current } : {}),
                })}
                tableProps={userTableProps}
              />
            </div>
          </Col>
        </Row>

        {userDialog.visible && (
          <AddUser
            visible={userDialog.visible}
            title={userDialog.title}
            userId={userDialog.userId}
            defaultDeptId={userDialog.defaultDeptId}
            defaultDeptName={userDialog.defaultDeptName}
            onClose={(submitted) => {
              dispatch({ userDialog: { visible: false, title: "" } })
              if (submitted) {
                dispatch({ selectedKeys: [] })
                void tableRef.current?.refresh()
              }
            }}
          />
        )}
        {authDialog.visible && (
          <AuthRole
            visible={authDialog.visible}
            userId={authDialog.userId}
            userName={authDialog.userName}
            onClose={(submitted) => {
              dispatch({ authDialog: { visible: false } })
              if (submitted) void tableRef.current?.refresh()
            }}
          />
        )}
        {resetPwdDialog.visible && (
          <ResetPwd
            visible={resetPwdDialog.visible}
            userId={resetPwdDialog.userId}
            userName={resetPwdDialog.userName}
            account={resetPwdDialog.account}
            onClose={() => dispatch({ resetPwdDialog: { visible: false } })}
          />
        )}
      </TableSection.Content>
    </TableSection>
  )
}
