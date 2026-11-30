import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Card, Col, Form, InputNumber, Loading, Radio, Row, Select, Switch, Tree } from "tdesign-react"
import api from "@/api"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import type { AddRoleProps, AddRoleState as AddRoleStateBase, FormConfig, MenuTreeNode, OptionItem } from "@/interface"
import type { RootState } from "@/store"
import { showMessage } from "@/utils/methods"
import { ORG_TYPE_OPTIONS, isPlatformOperator } from "@/utils/org"
import InputText from "@/components/InputText"

export type { AddRoleProps } from "@/interface"

function toMenuIds(keys: Array<string | number>): string[] {
  return keys.map((k) => String(k)).filter(Boolean)
}

type AddRoleState = AddRoleStateBase & {
  treeLoading: boolean
  submitting: boolean
}

const initialAddRoleState: AddRoleState = {
  menuTree: [],
  checkedKeys: [],
  treeLoading: false,
  loading: false,
  submitting: false,
}

function addRoleReducer(state: AddRoleState, patch: Partial<AddRoleState>): AddRoleState {
  return { ...state, ...patch }
}

export default function AddRole(props: AddRoleProps) {
  const { visible, title, roleId, onClose } = props
  const [form] = Form.useForm()
  const [state, dispatch] = useReducer(addRoleReducer, initialAddRoleState)
  const { menuTree, checkedKeys, treeLoading, loading, submitting } = state
  const isEdit = title === "修改角色"
  const loginOrgType = String(useSelector((s: RootState) => s.user.userInfo.companyType) ?? "platform")
  const platform = isPlatformOperator(loginOrgType)
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const showCompany = platform && (companyType === "customer" || companyType === "carrier")
  const [companyOptions, setCompanyOptions] = useState<OptionItem[]>([])
  const loadedOrgType = useRef("platform")
  const prevOrgType = useRef(companyType)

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
                <Select
                  clearable
                  filterable
                  disabled={isEdit}
                  placeholder={companyType === "carrier" ? "请选择所属承运商" : "请选择所属客户"}
                  options={companyOptions}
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
    [companyOptions, isEdit, companyType, platform, showCompany],
  )

  const loadMenuTree = useCallback(async () => {
    dispatch({ treeLoading: true })
    try {
      const res = await api.getMenus()
      dispatch({ menuTree: Array.isArray(res) ? (res as MenuTreeNode[]) : [] })
    } finally {
      dispatch({ treeLoading: false })
    }
  }, [])

  const loadMenuConfig = useCallback(async () => {
    if (!roleId) return
    try {
      const res = (await api.getMenuConfig({ roleId })) || {}
      dispatch({ checkedKeys: (res.checkedKeys ?? []).map((id) => String(id)) })
    } catch {
      dispatch({ checkedKeys: [] })
    }
  }, [roleId])

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      dispatch({ loading: true })
      try {
        await loadMenuTree()
        form.reset()
        form.setFieldsValue({ status: true, roleSort: 0, companyType: "platform" })
        loadedOrgType.current = "platform"
        if (!isEdit || !roleId) return
        const data = (await api.getRoleDetail({ roleId })) || {}
        loadedOrgType.current = data.companyType || "platform"
        form.setFieldsValue({
          roleCode: data.roleCode,
          roleKey: data.roleKey,
          roleName: data.roleName,
          status: data.status === 0 || data.status === "0",
          roleSort: data.roleSort ?? data.orderNum ?? 0,
          remark: data.remark,
          companyType: data.companyType || "platform",
          companyId: data.companyId != null && data.companyId !== "" ? String(data.companyId) : undefined,
        })
        await loadMenuConfig()
      } finally {
        dispatch({ loading: false })
      }
    }
    void init()
  }, [visible, roleId, isEdit, form, loadMenuTree, loadMenuConfig])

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

  useEffect(() => {
    if (!visible || !showCompany) return
    let cancelled = false
    const loadCompanies = async () => {
      try {
        const options =
          companyType === "carrier"
            ? ((await api.carrierPageQuery<{ carrierId: string | number; carrierName: string; status?: string | number }>({
                pageNum: 1,
                pageSize: 500,
              }))?.rows ?? [])
                .filter((item) => item.status == null || String(item.status) === "0")
                .map((item) => ({ label: item.carrierName, value: String(item.carrierId) }))
            : ((await api.customerAllQuery<{ customerId: string; customerName: string; status?: string | number }>()) ?? [])
                .filter((item) => item.status == null || String(item.status) === "0")
                .map((item) => ({ label: item.customerName, value: String(item.customerId) }))
        if (!cancelled) setCompanyOptions(options)
      } catch {
        if (!cancelled) setCompanyOptions([])
      }
    }
    void loadCompanies()
    return () => {
      cancelled = true
    }
  }, [visible, showCompany, companyType])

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
      const selectedType = values.companyType || (isEdit ? loadedOrgType.current : companyType)
      const params: Record<string, unknown> = {
        roleName: values.roleName,
        roleKey: values.roleKey?.trim(),
        status: values.status ? "0" : "1",
        roleSort: values.roleSort ?? 0,
        remark: values.remark ?? "",
        menuIds: toMenuIds(checkedKeys),
      }
      if (platform) {
        params.companyType = selectedType
        params.companyId =
          selectedType === "customer" || selectedType === "carrier" ? Number(values.companyId) : 0
      }
      if (isEdit) {
        // 编辑不改角色编码，权限字符随表单提交
        await api.updateRole({ ...params, roleId })
      } else {
        // 新增不传 roleCode，由后端自动生成数字编号
        await api.insertRole(params)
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
                    expandAll
                    value={checkedKeys}
                    keys={{ label: "menuName", value: "menuId", children: "children" }}
                    valueMode="all"
                    onChange={(value) => dispatch({ checkedKeys: value as Array<string | number> })}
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
