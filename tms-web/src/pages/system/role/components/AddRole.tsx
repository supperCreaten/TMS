import { useCallback, useEffect, useMemo, useReducer, useRef } from "react"
import { useSelector } from "react-redux"
import { Card, Col, Form, InputNumber, Loading, Radio, Row, Switch, Tree } from "tdesign-react"
import { getMenuConfig, getRoleDetail, updateRole, insertRole } from "@/api/role"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import OrgCompanySelect from "@/components/OrgCompanySelect"
import type { AddRoleProps, AddRoleState as AddRoleStateBase, FormConfig, MenuTreeNode } from "@/interface"
import type { RootState } from "@/store"
import { pickFormValues } from "@/utils/form"
import { showMessage } from "@/utils/methods"
import { ORG_TYPE_OPTIONS, isPlatformOperator } from "@/utils/org"
import InputText from "@/components/InputText"
import { getRoleMenuTree } from "../menuTreeCache"

export type { AddRoleProps } from "@/interface"

const initialRoleValues = {
  roleCode: undefined as string | undefined,
  roleKey: undefined as string | undefined,
  roleName: undefined as string | undefined,
  status: true,
  roleSort: 0,
  remark: undefined as string | undefined,
  companyType: "platform",
  companyId: undefined as string | undefined,
  companyName: undefined as string | undefined,
}

function toMenuIds(keys: Array<string | number>): string[] {
  return keys.flatMap((key) => {
    const text = `${key}`
    return (text && [text]) || []
  })
}

/** 懒加载时 children 可能是 true，只有节点数组才继续向下取值。 */
function childNodes(node?: MenuTreeNode): MenuTreeNode[] {
  const children = node?.children
  return Array.isArray(children) ? children : []
}

/**
 * 收集勾选项的全部祖先 menuId，用于菜单树展开回显。
 *
 * @param nodes 菜单树节点
 * @param checked 已勾选 menuId 集合
 * @param parentIds 当前路径祖先 ID
 * @param result 累计需展开的 ID 集合
 * @returns 需展开的 menuId 集合
 */
function collectExpandKeys(
  nodes: MenuTreeNode[] = [],
  checked: Set<string>,
  parentIds: Array<string | number> = [],
  result: Set<string> = new Set(),
): Set<string> {
  for (const node of nodes) {
    const id = `${node?.menuId}`
    const children = childNodes(node)
    if (checked.has(id) || children.some((child) => hasCheckedDescendant(child, checked))) {
      parentIds.forEach((pid) => result.add(`${pid}`))
      result.add(id)
    }
    if (children.length) {
      collectExpandKeys(children, checked, [...parentIds, node.menuId], result)
    }
  }
  return result
}

function hasCheckedDescendant(node: MenuTreeNode, checked: Set<string>): boolean {
  if (checked.has(`${node?.menuId}`)) return true
  const children = childNodes(node)
  return children.some((child) => hasCheckedDescendant(child, checked))
}

/**
 * 勾选节点 + 其全部祖先。半选时父节点不一定在 value 中，提交需补齐以便侧栏路由成层。
 *
 * @param nodes 菜单树
 * @param checkedKeys 当前勾选值
 * @returns 去重后的 menuId 列表
 */
function collectCheckedWithAncestors(
  nodes: MenuTreeNode[] = [],
  checkedKeys: Array<string | number>,
): string[] {
  const checked = new Set(checkedKeys.map((id) => `${id}`).filter(Boolean))
  const result = new Set(checked)

  const walk = (list: MenuTreeNode[], parents: string[]) => {
    for (const node of list) {
      const id = `${node?.menuId}`
      const children = childNodes(node)
      if (checked.has(id)) {
        parents.forEach((pid) => result.add(pid))
      }
      if (children.length) {
        walk(children, [...parents, id])
      }
    }
  }

  walk(nodes, [])
  return Array.from(result)
}

/**
 * 在菜单树中查找节点。
 *
 * @param nodes 菜单树
 * @param id menuId
 * @returns 节点或 null
 */
function findMenuNode(nodes: MenuTreeNode[] = [], id: string): MenuTreeNode | null {
  for (const node of nodes) {
    if (`${node?.menuId}` === id) return node
    const found = findMenuNode(childNodes(node), id)
    if (found) return found
  }
  return null
}

/**
 * 父子联动回显规范化：只保留叶子（或无子节点）勾选。
 * 丢弃「仅有父 id、无子孙 id」的父节点，避免联动把未授权子节点全部勾上；
 * 父级全选 / 半选由 Tree 根据子节点自行计算。
 *
 * @param tree 菜单树
 * @param keys 接口返回的勾选 id
 * @returns 适合联动 Tree 的 value
 */
function normalizeCheckedKeysForCascade(tree: MenuTreeNode[], keys: string[]): string[] {
  const checked = new Set(keys.filter(Boolean))
  const result: string[] = []

  for (const id of checked) {
    const node = findMenuNode(tree, id)
    if (!node) {
      result.push(id)
      continue
    }
    const children = childNodes(node)
    if (children.length === 0) {
      result.push(id)
    }
    // 有子节点的父 id 不写入 value，交给联动根据叶子推导全选/半选
  }

  return result
}

type AddRoleState = AddRoleStateBase & {
  treeLoading: boolean
  submitting: boolean
  expandedKeys: Array<string | number>
}

const initialAddRoleState: AddRoleState = {
  menuTree: [],
  checkedKeys: [],
  expandedKeys: [],
  treeLoading: false,
  loading: false,
  submitting: false,
}

function addRoleReducer(state: AddRoleState, patch: Partial<AddRoleState>): AddRoleState {
  return { ...state, ...patch }
}

/**
 * 角色新增 / 修改弹窗（含菜单权限树）。
 *
 * @param props 弹窗参数与 roleId
 * @returns 角色表单弹窗 JSX
 */
export default function AddRole(props: AddRoleProps) {
  const { visible, title, roleId, onClose } = props
  const [form] = Form.useForm()
  const [state, dispatch] = useReducer(addRoleReducer, initialAddRoleState)
  const { menuTree, checkedKeys, expandedKeys, treeLoading, loading, submitting } = state
  const isEdit = title === "修改角色"
  const loginOrgType = useSelector((s: RootState) => s.user.userInfo?.companyType) ?? "platform"
  const platform = isPlatformOperator(loginOrgType)
  const companyType = (Form.useWatch("companyType", form) as string | undefined) ?? "platform"
  const showCompany = platform && (companyType === "customer" || companyType === "carrier")
  const loadedOrgType = useRef("platform")
  const prevOrgType = useRef(companyType)

  /**
   * 角色基本信息表单配置。
   *
   * @returns BasicForm formConfig
   */
  const formConfig = useMemo(
    (): FormConfig[] => [
      ...(platform
        ? [
            {
              label: "组织类型",
              name: "companyType",
              colProps: { span: 12 },
              rules: [{ required: true, message: "请选择组织类型" }],
              component: <Radio.Group disabled={isEdit} options={ORG_TYPE_OPTIONS} />,
            } satisfies FormConfig,
          ]
        : []),
      ...(showCompany
        ? [
            {
              label: companyType === "carrier" ? "所属承运商" : "所属客户",
              name: "companyId",
              colProps: { span: 12 },
              rules: [{ required: true, message: companyType === "carrier" ? "请选择所属承运商" : "请选择所属客户" }],
              component: (
                <OrgCompanySelect
                  form={form}
                  orgType={companyType === "carrier" ? "carrier" : "customer"}
                  disabled={isEdit}
                  placeholder={companyType === "carrier" ? "请选择所属承运商" : "请选择所属客户"}
                />
              ),
            } satisfies FormConfig,
          ]
        : []),
      {
        label: "角色编码",
        name: "roleCode",
        colProps: { span: 12 },
        component: (
          <InputText disabled placeholder={isEdit ? "角色编码" : "保存后自动生成数字编号"} />
        ),
      },
      {
        label: "权限字符",
        name: "roleKey",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入权限字符" }],
        component: <InputText clearable placeholder="如 admin、dispatcher" />,
      },
      {
        label: "角色名称",
        name: "roleName",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入角色名称" }],
        component: <InputText clearable placeholder="请输入角色名称" />,
      },
      {
        label: "排序",
        name: "roleSort",
        colProps: { span: 12 },
        component: <InputNumber min={0} theme="normal" className="w-full" placeholder="请输入排序" />,
      },
      {
        label: "状态",
        name: "status",
        colProps: { span: 12 },
        component: <Switch label={["启用", "停用"]} />,
      },
      {
        label: "备注",
        name: "remark",
        colProps: { span: 12 },
        component: <InputText clearable maxlength={500} placeholder="请输入备注" />,
      },
    ],
    [form, isEdit, companyType, platform, showCompany],
  )

  /**
   * 编辑时加载角色已勾选菜单并计算展开键。
   *
   * @param tree 完整菜单树
   */
  const loadMenuConfig = useCallback(async (tree: MenuTreeNode[]) => {
    if (!roleId) return
    try {
      const res = (await getMenuConfig({ roleId })) ?? {}
      const keys = (res?.checkedKeys ?? []).map((id) => `${id}`)
      const expandSet = collectExpandKeys(tree, new Set(keys))
      dispatch({
        checkedKeys: normalizeCheckedKeysForCascade(tree, keys),
        expandedKeys: Array.from(expandSet),
      })
    } catch {
      dispatch({ checkedKeys: [], expandedKeys: [] })
    }
  }, [roleId])

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      dispatch({ loading: true })
      try {
        const tree = await getRoleMenuTree(true, isEdit ? roleId : undefined)
        dispatch({ menuTree: tree })
        form.reset()
        form.setFieldsValue({ status: true, roleSort: 0, companyType: "platform" })
        loadedOrgType.current = "platform"
        if (!isEdit || !roleId) {
          dispatch({ checkedKeys: [], expandedKeys: [] })
          return
        }
        const data = await getRoleDetail({ roleId })
        loadedOrgType.current = data?.companyType ?? "platform"
        const next = pickFormValues(initialRoleValues, {
          ...data,
          status: data?.status === 0 || data?.status === "0",
          roleSort: data?.roleSort ?? data?.orderNum,
        })
        next.companyId != null && next.companyId !== "" && (next.companyId = `${next.companyId}`)
        form.setFieldsValue(next)
        await loadMenuConfig(tree)
      } finally {
        dispatch({ loading: false })
      }
    }
    void init()
  }, [visible, roleId, isEdit, form, loadMenuConfig])

  useEffect(() => {
    if (!visible) {
      prevOrgType.current = "platform"
      return
    }
    if (!platform || isEdit || prevOrgType.current === companyType) {
      prevOrgType.current = companyType
      return
    }
    prevOrgType.current = companyType
    form.setFieldsValue({ companyId: undefined })
  }, [visible, platform, isEdit, companyType, form])

  /**
   * 校验表单与菜单勾选后提交角色数据。
   */
  const handleSubmit = async () => {
    const validate = await form.validate()
    if (validate !== true) return
    if (!checkedKeys.length) {
      showMessage("请选择菜单权限", "warning")
      return
    }
    dispatch({ submitting: true })
    try {
      const values = form.getFieldsValue(true) as {
        roleCode?: string
        roleKey?: string
        roleName?: string
        status?: boolean
        roleSort?: number
        remark?: string
        companyType?: string
        companyId?: string
      }
      const selectedType = values.companyType || (isEdit && loadedOrgType.current) || companyType
      const params: Record<string, unknown> = {
        roleName: values.roleName,
        roleKey: values.roleKey?.trim(),
        status: values.status ? "0" : "1",
        roleSort: values.roleSort ?? 0,
        remark: values.remark ?? "",
        // 半选父节点可能不在 value 中，提交时补齐祖先保证菜单可路由
        menuIds: toMenuIds(collectCheckedWithAncestors(menuTree, checkedKeys)),
      }
      if (platform) {
        params.companyType = selectedType
        params.companyId =
          selectedType === "customer" || selectedType === "carrier" ? values.companyId : 0
      }
      if (isEdit) {
        // 编辑不改角色编码，权限字符随表单提交
        await updateRole({ ...params, roleId })
      } else {
        // 新增不传 roleCode，由后端自动生成数字编号
        await insertRole(params)
      }
      showMessage(`${title}成功`, "success")
      onClose(true)
    } finally {
      dispatch({ submitting: false })
    }
  }

  return (
    <BasicDialog
      visible={visible}
      header={title}
      width={980}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <Loading loading={loading} showOverlay>
        <Row gutter={16}>
          <Col span={5}>
            <Card title="基本信息" bordered className="h-full">
              <BasicForm form={form} formConfig={formConfig} labelWidth={80} labelAlign="right" />
            </Card>
          </Col>
          <Col span={7}>
            <Card title="菜单权限" bordered className="h-full">
              <Loading loading={treeLoading}>
                <div className="h-80 overflow-auto rounded border border-(--td-component-border) bg-(--td-bg-color-container) p-2">
                  <Tree
                    data={menuTree}
                    checkable
                    value={checkedKeys}
                    expanded={expandedKeys}
                    keys={{ label: "menuName", value: "menuId", children: "children" }}
                    valueMode="all"
                    onChange={(value) => dispatch({ checkedKeys: value as Array<string | number> })}
                    onExpand={(value) => dispatch({ expandedKeys: value as Array<string | number> })}
                  />
                </div>
              </Loading>
            </Card>
          </Col>
        </Row>
      </Loading>
    </BasicDialog>
  )
}
