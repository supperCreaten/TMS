import { useEffect, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { Form, InputNumber, Radio } from "tdesign-react"
import { getDepts, getDeptDetail, updateDept, insertDept } from "@/api/dept"
import BasicDialog from "@/components/BasicDialog"
import BasicForm from "@/components/BasicForm"
import LazyNameTreeSelect from "@/components/LazyNameTreeSelect"
import OrgCompanySelect from "@/components/OrgCompanySelect"
import type { AddDeptProps, DeptDetail, DeptFormValues, DeptTreeNode, FormConfig } from "@/interface"
import type { RootState } from "@/store"
import { showMessage } from "@/utils/methods"
import { ORG_TYPE_OPTIONS, isPlatformOperator, orgScopeQuery } from "@/utils/org"
import { markLazyChildren } from "@/utils/tree/lazy"
import InputText from "@/components/InputText"

export type { DeptTreeNode } from "@/interface"

const STATUS_OPTIONS = [
  { label: "正常", value: "0" },
  { label: "停用", value: "1" },
]

const ROOT_DEPT_TREE: DeptTreeNode[] = [{ deptId: "0", deptName: "主类目", children: true }]

const initialValues: DeptFormValues = {
  parentId: "0",
  parentName: "主类目",
  orderNum: 0,
  status: "0",
  companyType: "platform",
}

function asOptionValue(value?: string | number, fallback = "0") {
  return value == null || value === "" ? fallback : `${value}`
}

function toLazyDeptNodes(list: DeptTreeNode[] = []): DeptTreeNode[] {
  return markLazyChildren(list as unknown as Array<Record<string, unknown>>, { idKey: "deptId" }) as unknown as DeptTreeNode[]
}

async function loadDeptChildren(parentId: string | number, org?: Record<string, unknown>) {
  const data = await getDepts({ lazy: true, parentId, ...org })
  return toLazyDeptNodes(Array.isArray(data) ? (data as unknown as DeptTreeNode[]) : [])
}

function mapDetailToForm(data?: DeptDetail): DeptFormValues {
  const parentId = data?.parentId != null && data.parentId !== "" ? String(data.parentId) : "0"
  return {
    parentId,
    parentName: data?.parentName || (parentId === "0" ? "主类目" : ""),
    deptName: data?.deptName,
    orderNum: data?.orderNum ?? 0,
    leader: data?.leader || undefined,
    phone: data?.phone || undefined,
    email: data?.email || undefined,
    status: asOptionValue(data?.status, "0"),
    companyType: data?.companyType || "platform",
    companyId: data?.companyId != null && data.companyId !== "" ? String(data.companyId) : undefined,
    companyName: data?.companyName,
  }
}

export type { AddDeptProps } from "@/interface"

/**
 * 上级部门树选择字段（内部 watch 组织范围，避免 formConfig 随 parentId/org 重建）。
 *
 * @param props.form 部门表单实例
 * @param props.platform 是否平台操作员
 * @returns 上级部门 LazyNameTreeSelect
 */
function ParentDeptField({
  form,
  platform,
}: {
  form: ReturnType<typeof Form.useForm>[0]
  platform: boolean
}) {
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const watchedParentId = Form.useWatch("parentId", form) as string | undefined
  const showCompany = platform && (companyType === "customer" || companyType === "carrier")
  const scopeQuery = orgScopeQuery(platform, companyType, selectedOrgId)

  return (
    <LazyNameTreeSelect
      key={`${companyType}-${selectedOrgId ?? ""}`}
      nodeId={watchedParentId}
      onNodeId={(id) => form.setFieldsValue({ parentId: id })}
      data={ROOT_DEPT_TREE as never}
      idKey="deptId"
      nameKey="deptName"
      loadChildren={(id) => loadDeptChildren(id, scopeQuery ?? undefined)}
      disabled={showCompany && !selectedOrgId}
      placeholder={showCompany && !selectedOrgId ? "请先选择公司" : "选择上级部门"}
    />
  )
}

/**
 * 部门新增 / 修改弹窗（共用）。
 *
 * @param props 弹窗可见性、标题、部门 ID、父级信息及关闭回调
 * @returns 部门表单弹窗 JSX
 */
export default function AddDept(props: AddDeptProps) {
  const { visible, title, deptId, parentId, parentName, onClose } = props
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const isEdit = Boolean(deptId) && title.includes("修改")
  const loginOrgType = String(useSelector((s: RootState) => s.user.userInfo.companyType) ?? "platform")
  const platform = isPlatformOperator(loginOrgType)
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const showCompany = platform && (companyType === "customer" || companyType === "carrier")
  const loadedOrgType = useRef("platform")
  const prevOrgType = useRef(companyType)

  /**
   * 部门表单字段配置（组织类型、公司、上级部门及基础信息）。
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
        label: "上级部门",
        name: "parentName",
        colProps: { span: 12 },
        component: <ParentDeptField form={form} platform={platform} />,
      },
      {
        label: "部门名称",
        name: "deptName",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请输入部门名称" }],
        component: <InputText clearable placeholder="请输入部门名称" />,
      },
      {
        label: "显示排序",
        name: "orderNum",
        colProps: { span: 6 },
        rules: [{ required: true, message: "请输入显示排序" }],
        component: <InputNumber min={0} theme="normal" placeholder="排序" className="w-full" />,
      },
      {
        label: "负责人",
        name: "leader",
        colProps: { span: 6 },
        component: <InputText clearable placeholder="请输入负责人" />,
      },
      {
        label: "联系电话",
        name: "phone",
        colProps: { span: 6 },
        component: <InputText clearable placeholder="请输入联系电话" />,
      },
      {
        label: "邮箱",
        name: "email",
        colProps: { span: 6 },
        component: <InputText clearable placeholder="请输入邮箱" />,
      },
      {
        label: "部门状态",
        name: "status",
        colProps: { span: 6 },
        component: <Radio.Group options={STATUS_OPTIONS} />,
      },
    ],
    [companyType, form, isEdit, platform, showCompany],
  )

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      setLoading(true)
      try {
        form.reset()
        form.setFieldsValue({ ...initialValues })
        loadedOrgType.current = "platform"
        if (parentId && !isEdit) {
          form.setFieldsValue({ parentId, parentName: parentName || "" })
        }
        if (!isEdit || !deptId) return
        const data = await getDeptDetail({ deptId })
        form.setFieldsValue(mapDetailToForm(data || {}))
        loadedOrgType.current = data?.companyType || "platform"
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [visible, deptId, parentId, parentName, title, isEdit, form])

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
    form.setFieldsValue({ companyId: undefined, parentId: "0", parentName: "主类目" })
  }, [visible, platform, isEdit, companyType, form])

  /**
   * 校验并提交部门新增或更新。
   */
  const handleSubmit = async () => {
    const validate = await form.validate()
    if (validate !== true) return
    setSubmitting(true)
    try {
      const values = form.getFieldsValue(true) as DeptFormValues
      const selectedType = values.companyType || (isEdit ? loadedOrgType.current : companyType)
      const payload: Record<string, unknown> = {
        ...(isEdit && deptId ? { deptId } : {}),
        parentId: values.parentId ?? "0",
        parentName: values.parentName ?? "主类目",
        deptName: values.deptName,
        orderNum: values.orderNum ?? 0,
        leader: values.leader ?? "",
        phone: values.phone ?? "",
        email: values.email ?? "",
        status: values.status ?? "0",
      }
      if (platform && !isEdit) {
        payload.companyType = selectedType
        payload.companyId =
          selectedType === "customer" || selectedType === "carrier" ? Number(values.companyId) : 0
      }
      if (isEdit) {
        await updateDept(payload)
      } else {
        await insertDept(payload)
      }
      showMessage(`${title}成功`, "success")
      onClose(true)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <BasicDialog
      visible={visible}
      header={title}
      width={720}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <div className={loading ? "pointer-events-none opacity-60" : undefined}>
        <BasicForm form={form} formConfig={formConfig} labelWidth={90} gutter={[24, 0]} reserveErrorSpace />
      </div>
    </BasicDialog>
  )
}
