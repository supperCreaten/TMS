import { useEffect, useMemo, useReducer, useRef } from "react"
import { useSelector } from "react-redux"
import InputText from "@/components/InputText"
import { Form, Radio, Select } from "tdesign-react"
import api from "@/api"
import BasicDialog from "@/components/BasicDialog"
import LazyNameTreeSelect from "@/components/LazyNameTreeSelect"
import BasicForm from "@/components/BasicForm"
import PasswordStrength from "@/components/PasswordStrength"
import { validatePasswordStrength } from "@/components/PasswordStrength/validate"
import type {
  AddUserProps,
  AddUserState as AddUserStateBase,
  DeptTreeNode,
  FormConfig,
  OptionItem,
  UserDetail,
  UserFormValues,
} from "@/interface"
import type { RootState } from "@/store"
import { showMessage } from "@/utils/methods"
import { orgScopeQuery } from "@/utils/org"
import { markLazyChildren } from "@/utils/tree/lazy"

const SELECT_SCROLL = { type: "virtual" as const }

const SEX_OPTIONS = [
  { label: "男", value: "男" },
  { label: "女", value: "女" },
  { label: "未知", value: "未知" },
]

const STATUS_OPTIONS = [
  { label: "正常", value: "0" },
  { label: "停用", value: "1" },
]

const ORG_TYPE_OPTIONS = [
  { label: "平台内部", value: "platform" },
  { label: "客户", value: "customer" },
  { label: "承运商", value: "carrier" },
]

type CompanySeed = { id?: string; name?: string; companyType?: string }

const initialValues: UserFormValues = {
  sex: "男",
  status: "0",
  roleIds: [],
  remark: "",
}

type AddUserState = AddUserStateBase & {
  submitting: boolean
  companyOptions: OptionItem[]
  companySeed?: CompanySeed
}

const initialAddUserState: AddUserState = {
  loading: false,
  submitting: false,
  deptTree: [],
  postOptions: [],
  roleOptions: [],
  companyOptions: [],
}

function addUserReducer(state: AddUserState, patch: Partial<AddUserState>): AddUserState {
  return { ...state, ...patch }
}

function asOptionValue(value?: string | number, fallback = "") {
  return value == null || value === "" ? fallback : `${value}`
}

function toLazyDeptNodes(list: DeptTreeNode[] = []): DeptTreeNode[] {
  return markLazyChildren(list as unknown as Array<Record<string, unknown>>, { idKey: "deptId" }) as unknown as DeptTreeNode[]
}

const loadDeptChildren = async (parentId: string | number, org?: Record<string, unknown>) => {
  const data = await api.getDepts({ lazy: true, parentId, status: "0", ...org })
  return toLazyDeptNodes(Array.isArray(data) ? (data as unknown as DeptTreeNode[]) : [])
}

function mapDetailToForm(data?: UserDetail): UserFormValues {
  return {
    nickName: data?.nickName,
    deptId: data?.deptId != null && data.deptId !== "" ? String(data.deptId) : undefined,
    deptName: data?.deptName,
    phone: data?.phone || data?.phonenumber,
    email: data?.email,
    account: data?.account || data?.userName,
    password: undefined,
    sex: data?.sex || "男",
    status: asOptionValue(data?.status, "0"),
    postId: data?.postId != null && data.postId !== "" ? String(data.postId) : undefined,
    roleIds: (data?.roleIds ?? []).map((id) => String(id)),
    remark: data?.remark ?? "",
    companyType: data?.companyType || "platform",
    companyId: data?.companyId != null && data.companyId !== "" ? String(data.companyId) : undefined,
  }
}

function activeCompanyOptions(list: Array<{ id: string | number; name?: string; status?: string | number }>, seed?: CompanySeed, companyType?: string) {
  const options = list
    .filter((item) => item.status == null || item.status === "" || String(item.status) === "0")
    .filter((item) => item.name)
    .map((item) => ({ label: String(item.name), value: String(item.id) }))
  if (seed?.id && seed.companyType === companyType && !options.some((item) => item.value === seed.id)) {
    options.unshift({ label: seed.name || seed.id, value: seed.id })
  }
  return options
}

export type { AddUserProps } from "@/interface"

export default function AddUser(props: AddUserProps) {
  const { visible, title, userId, defaultDeptId, defaultDeptName, onClose } = props
  const [form] = Form.useForm()
  const [state, dispatch] = useReducer(addUserReducer, initialAddUserState)
  const { loading, submitting, deptTree, postOptions, roleOptions, companyOptions, companySeed } = state
  const isEdit = Boolean(userId) && title.includes("修改")
  const loginOrgType = String(useSelector((s: RootState) => s.user.userInfo.companyType) ?? "platform")
  const isPlatformOperator = loginOrgType !== "customer" && loginOrgType !== "carrier"
  const password = (Form.useWatch("password", form) as string) || ""
  const selectedDeptId = Form.useWatch("deptId", form) as string | undefined
  const deptLoadedKey = useRef("")
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const showOrgType = isPlatformOperator
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
  const orgReady = !showCompany || Boolean(selectedOrgId)
  const scopeQuery = orgScopeQuery(isPlatformOperator, companyType, selectedOrgId)
  const prevOrgType = useRef(companyType)
  const prevOrgId = useRef<string | undefined>(undefined)
  const loadedOrgType = useRef("platform")

  const passwordRules = useMemo(
    () =>
      isEdit
        ? [
            { min: 6, message: "密码长度不能少于6位" },
            { max: 20, message: "密码长度不能超过20位" },
            {
              validator: (val: unknown) =>
                !val || validatePasswordStrength(String(val)).ok,
              message: "密码强度过弱，请包含大小写字母、数字或特殊字符",
            },
          ]
        : [
            { required: true, message: "请输入用户密码" },
            { min: 6, message: "密码长度不能少于6位" },
            { max: 20, message: "密码长度不能超过20位" },
            {
              validator: (val: unknown) => validatePasswordStrength(String(val ?? "")).ok,
              message: "密码强度过弱，请包含大小写字母、数字或特殊字符",
            },
          ],
    [isEdit],
  )

  const formConfig = useMemo(
    (): FormConfig[] => [
      {
        label: "昵称",
        name: "nickName",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请输入昵称" }],
        component: <InputText clearable placeholder="昵称" />,
      },
      ...(showOrgType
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
              colProps: { span: 6 },
              rules: [{ required: true, message: companyType === "carrier" ? "请选择所属承运商" : "请选择所属客户" }],
              component: (
                <Select
                  clearable
                  filterable
                  placeholder={companyType === "carrier" ? "请选择所属承运商" : "请选择所属客户"}
                  options={companyOptions}
                  scroll={SELECT_SCROLL}
                />
              ),
            } satisfies FormConfig,
          ]
        : []),
      {
        label: "归属部门",
        name: "deptName",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请选择归属部门" }],
        component: (
          <LazyNameTreeSelect
            key={`${companyType}-${selectedOrgId ?? ""}`}
            nodeId={selectedDeptId}
            onNodeId={(id) => form.setFieldsValue({ deptId: id, postId: undefined })}
            data={deptTree as never}
            idKey="deptId"
            nameKey="deptName"
            loadChildren={(id) => loadDeptChildren(id, scopeQuery ?? undefined)}
            disabled={!orgReady}
            placeholder={orgReady ? "请选择归属部门" : "请先选择公司"}
            onPopupVisibleChange={(open) => {
              if (!open || !scopeQuery) return
              const key = JSON.stringify(scopeQuery)
              if (deptLoadedKey.current === key && deptTree.length) return
              void loadDeptChildren(0, scopeQuery).then((list) => {
                deptLoadedKey.current = key
                dispatch({ deptTree: list })
              })
            }}
          />
        ),
      },
      {
        label: "手机号码",
        name: "phone",
        colProps: { span: 6 },
        rules: [
          { required: true, message: "请输入手机号码" },
          { pattern: /^1\d{10}$/, message: "请输入正确的手机号码" },
        ],
        component: <InputText clearable maxlength={11} placeholder="请输入手机号码" />,
      },
      {
        label: "邮箱",
        name: "email",
        colProps: { span: 6 },
        rules: [{ email: true, message: "请输入正确的邮箱地址" }],
        component: <InputText clearable placeholder="请输入邮箱" />,
      },
      {
        label: "账号",
        name: "account",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请输入账号" }],
        component: <InputText clearable disabled={isEdit} placeholder="请输入账号" />,
      },
      {
        label: "用户密码",
        name: "password",
        colProps: { span: 6 },
        rules: passwordRules,
        component: (
          <InputText
            type="password"
            clearable
            autocomplete="new-password"
            placeholder={isEdit ? "不修改请留空" : "请输入 6-20 位密码"}
          />
        ),
      },
      {
        label: "用户性别",
        name: "sex",
        colProps: { span: 6 },
        component: <Select clearable placeholder="请选择" options={SEX_OPTIONS} />,
      },
      {
        label: "状态",
        name: "status",
        colProps: { span: 6 },
        component: <Radio.Group options={STATUS_OPTIONS} />,
      },
      {
        label: "岗位",
        name: "postId",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请选择岗位" }],
        component: (
          <Select
            clearable
            filterable
            placeholder={selectedDeptId ? "请选择岗位" : orgReady ? "请先选择归属部门" : "请先选择公司"}
            disabled={!selectedDeptId}
            options={postOptions}
            scroll={SELECT_SCROLL}
          />
        ),
      },
      {
        label: "角色",
        name: "roleIds",
        colProps: { span: 6 },
        component: (
          <Select
            clearable
            filterable
            multiple
            disabled={!orgReady}
            placeholder={orgReady ? "请选择" : "请先选择公司"}
            options={roleOptions}
            scroll={SELECT_SCROLL}
          />
        ),
      },
      {
        label: "备注",
        name: "remark",
        colProps: { span: 12 },
        component: (
          <InputText textarea maxlength={200} placeholder="请输入内容" autosize={{ minRows: 3, maxRows: 5 }} />
        ),
      },
    ],
    [companyOptions, companyType, deptTree, form, isEdit, orgReady, passwordRules, postOptions, roleOptions, scopeQuery, selectedDeptId, selectedOrgId, showCompany, showOrgType],
  )

  const formConfigWithStrength = useMemo(
    () =>
      formConfig.map((item) =>
        item.name === "password"
          ? { ...item, tips: password ? <PasswordStrength password={password} /> : undefined }
          : item,
      ),
    [formConfig, password],
  )

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      dispatch({ loading: true })
      try {
        form.reset()
        form.setFieldsValue({
          ...initialValues,
          companyType: "platform",
          ...(defaultDeptId ? { deptId: defaultDeptId, deptName: defaultDeptName } : {}),
        })
        loadedOrgType.current = "platform"
        deptLoadedKey.current = ""
        dispatch({ postOptions: [], companyOptions: [], companySeed: undefined, deptTree: [], roleOptions: [] })

        if (!isEdit || !userId) return
        const detail = (await api.getUserDetail({ userId })) || {}
        form.setFieldsValue(mapDetailToForm(detail))
        loadedOrgType.current = detail.companyType || "platform"
        dispatch({
          companySeed: {
            id: detail.companyId != null && detail.companyId !== "" ? String(detail.companyId) : undefined,
            name: detail.companyName,
            companyType: detail.companyType || "platform",
          },
        })
      } finally {
        dispatch({ loading: false })
      }
    }
    void init()
  }, [visible, userId, isEdit, defaultDeptId, defaultDeptName, form])

  useEffect(() => {
    if (!visible) {
      prevOrgType.current = "platform"
      return
    }
    if (!isPlatformOperator || isEdit || prevOrgType.current === companyType) {
      prevOrgType.current = companyType
      return
    }
    prevOrgType.current = companyType
    form.setFieldsValue({ companyId: undefined, deptId: undefined, deptName: undefined, postId: undefined, roleIds: [] })
    deptLoadedKey.current = ""
    dispatch({ postOptions: [], deptTree: [], roleOptions: [] })
  }, [visible, isPlatformOperator, isEdit, companyType, form])

  useEffect(() => {
    if (!visible) {
      prevOrgId.current = undefined
      return
    }
    const current = selectedOrgId ? String(selectedOrgId) : undefined
    if (prevOrgId.current && prevOrgId.current !== current) {
      form.setFieldsValue({ deptId: undefined, deptName: undefined, postId: undefined, roleIds: [] })
      deptLoadedKey.current = ""
      dispatch({ postOptions: [], deptTree: [] })
    }
    prevOrgId.current = current
  }, [visible, isEdit, selectedOrgId, form])

  useEffect(() => {
    if (!visible) return
    const query = orgScopeQuery(isPlatformOperator, companyType, selectedOrgId)
    if (!query) {
      dispatch({ roleOptions: [] })
      return
    }
    let cancelled = false
    const loadScoped = async () => {
      try {
        const roleRes = await api.getRoleList<{ roleId: string | number; roleName: string }>({
          pageNum: 1,
          pageSize: 500,
          status: "0",
          ...query,
        })
        if (cancelled) return
        const roles = Array.isArray(roleRes?.rows) ? roleRes.rows : []
        dispatch({
          roleOptions: roles.map((item) => ({ label: item.roleName, value: String(item.roleId) })),
        })
      } catch {
        if (!cancelled) dispatch({ roleOptions: [] })
      }
    }
    void loadScoped()
    return () => {
      cancelled = true
    }
  }, [visible, isPlatformOperator, companyType, selectedOrgId])

  useEffect(() => {
    if (!visible || !showCompany) return
    let cancelled = false
    const loadCompanies = async () => {
      try {
        const list =
          companyType === "carrier"
            ? ((await api.carrierPageQuery<{ carrierId: string | number; carrierName: string; status?: string | number }>({
                pageNum: 1,
                pageSize: 500,
              }))?.rows ?? []).map((item) => ({
                id: item.carrierId,
                name: item.carrierName,
                status: item.status,
              }))
            : ((await api.customerAllQuery<{ customerId: string; customerName: string; status?: string | number }>()) ?? []).map(
                (item) => ({
                  id: item.customerId,
                  name: item.customerName,
                  status: item.status,
                }),
              )
        if (!cancelled) dispatch({ companyOptions: activeCompanyOptions(list, companySeed, companyType) })
      } catch {
        if (!cancelled) dispatch({ companyOptions: activeCompanyOptions([], companySeed, companyType) })
      }
    }
    void loadCompanies()
    return () => {
      cancelled = true
    }
  }, [visible, showCompany, companyType, companySeed])

  useEffect(() => {
    if (!visible) return
    const deptId = selectedDeptId ? String(selectedDeptId) : ""
    if (!deptId) {
      dispatch({ postOptions: [] })
      return
    }
    let cancelled = false
    const loadPosts = async () => {
      try {
        const postRes = await api.getPostList<{ postId: string | number; postName: string }>({
          pageNum: 1,
          pageSize: 500,
          status: "0",
          deptId,
        })
        if (cancelled) return
        const posts = Array.isArray(postRes?.rows) ? postRes.rows : []
        dispatch({
          postOptions: posts.map((item) => ({ label: item.postName, value: String(item.postId) })),
        })
      } catch {
        if (!cancelled) dispatch({ postOptions: [] })
      }
    }
    void loadPosts()
    return () => {
      cancelled = true
    }
  }, [visible, selectedDeptId])

  const handleSubmit = async () => {
    const validate = await form.validate()
    if (validate !== true) return
    dispatch({ submitting: true })
    try {
      const values = form.getFieldsValue(true) as UserFormValues
      const selectedType = values.companyType || (isEdit ? loadedOrgType.current : companyType)
      const payload: Record<string, unknown> = {
        ...(isEdit && userId ? { userId } : {}),
        nickName: values.nickName?.trim(),
        deptId: values.deptId ?? "",
        deptName: values.deptName,
        phone: values.phone?.trim(),
        email: values.email?.trim() || undefined,
        account: values.account?.trim(),
        userName: values.account?.trim(),
        sex: values.sex || "男",
        status: values.status ?? "0",
        postId: values.postId ?? "",
        roleIds: (values.roleIds ?? []).map((id) => Number(id)),
        remark: values.remark ?? "",
      }
      if (isPlatformOperator) {
        payload.companyType = selectedType
        payload.companyId =
          selectedType === "customer" || selectedType === "carrier" ? Number(values.companyId) : 0
      }
      if (!isEdit || values.password) {
        payload.password = values.password
      }
      if (isEdit) {
        await api.updateUser(payload)
      } else {
        await api.insertUser(payload)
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
      width={760}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <div className={loading ? "pointer-events-none opacity-60" : undefined}>
        <BasicForm
          form={form}
          formConfig={formConfigWithStrength}
          labelWidth={90}
          gutter={[24, 0]}
          reserveErrorSpace
        />
      </div>
    </BasicDialog>
  )
}
