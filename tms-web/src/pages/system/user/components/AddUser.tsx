import { useEffect, useMemo, useReducer, useRef } from "react"
import { useSelector } from "react-redux"
import InputText from "@/components/InputText"
import { Form, Radio, Select } from "tdesign-react"
import api from "@/api"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import PasswordStrength from "@/components/PasswordStrength"
import { validatePasswordStrength } from "@/components/PasswordStrength/validate"
import type { AddUserProps, FormConfig, UserDetail, UserFormValues } from "@/interface"
import type { RootState } from "@/store"
import { showMessage } from "@/utils/methods"
import { UserCompanyField, UserDeptField, UserPostField, UserRoleField } from "./AddUserFields"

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

type AddUserState = {
  loading: boolean
  submitting: boolean
  companySeed?: CompanySeed
}

const initialAddUserState: AddUserState = {
  loading: false,
  submitting: false,
}

function addUserReducer(state: AddUserState, patch: Partial<AddUserState>): AddUserState {
  return { ...state, ...patch }
}

function asOptionValue(value?: string | number, fallback = "") {
  return value == null || value === "" ? fallback : `${value}`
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
    companyName: data?.companyName,
  }
}

/** 密码强度提示独立组件，避免 password watch 重建整份 formConfig */
function PasswordStrengthTips({ form }: { form: ReturnType<typeof Form.useForm>[0] }) {
  const password = (Form.useWatch("password", form) as string) || ""
  if (!password) return null
  return <PasswordStrength password={password} />
}

export type { AddUserProps } from "@/interface"

export default function AddUser(props: AddUserProps) {
  const { visible, title, userId, defaultDeptId, defaultDeptName, onClose } = props
  const [form] = Form.useForm()
  const [state, dispatch] = useReducer(addUserReducer, initialAddUserState)
  const { loading, submitting, companySeed } = state
  const isEdit = Boolean(userId) && title.includes("修改")
  const loginOrgType = String(useSelector((s: RootState) => s.user.userInfo.companyType) ?? "platform")
  const isPlatformOperator = loginOrgType !== "customer" && loginOrgType !== "carrier"
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const showOrgType = isPlatformOperator
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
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
              component: <UserCompanyField form={form} companySeed={companySeed} />,
            } satisfies FormConfig,
          ]
        : []),
      {
        label: "归属部门",
        name: "deptName",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请选择归属部门" }],
        component: <UserDeptField form={form} isPlatformOperator={isPlatformOperator} />,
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
        tips: <PasswordStrengthTips form={form} />,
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
        component: <UserPostField form={form} isPlatformOperator={isPlatformOperator} />,
      },
      {
        label: "角色",
        name: "roleIds",
        colProps: { span: 6 },
        component: <UserRoleField form={form} isPlatformOperator={isPlatformOperator} />,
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
    [companySeed, companyType, form, isEdit, isPlatformOperator, passwordRules, showCompany, showOrgType],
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
        dispatch({ companySeed: undefined })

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
    form.setFieldsValue({
      companyId: undefined,
      companyName: undefined,
      deptId: undefined,
      deptName: undefined,
      postId: undefined,
      roleIds: [],
    })
  }, [visible, isPlatformOperator, isEdit, companyType, form])

  useEffect(() => {
    if (!visible) {
      prevOrgId.current = undefined
      return
    }
    const current = selectedOrgId ? String(selectedOrgId) : undefined
    if (prevOrgId.current && prevOrgId.current !== current) {
      form.setFieldsValue({ deptId: undefined, deptName: undefined, postId: undefined, roleIds: [] })
    }
    prevOrgId.current = current
  }, [visible, isEdit, selectedOrgId, form])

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
          formConfig={formConfig}
          labelWidth={90}
          gutter={[24, 0]}
          reserveErrorSpace
        />
      </div>
    </BasicDialog>
  )
}
