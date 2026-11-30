import { useEffect, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import InputText from "@/components/InputText"
import { Form, InputNumber, Radio, Select } from "tdesign-react"
import api from "@/api"
import BasicDialog from "@/components/BasicDialog"
import LazyNameTreeSelect from "@/components/LazyNameTreeSelect"
import BasicForm from "@/components/BasicForm"
import type { AddPostProps, DeptTreeNode, FormConfig, OptionItem, PostDetail, PostFormValues } from "@/interface"
import type { RootState } from "@/store"
import { showMessage } from "@/utils/methods"
import { ORG_TYPE_OPTIONS, isPlatformOperator, orgScopeQuery } from "@/utils/org"
import { markLazyChildren } from "@/utils/tree/lazy"

const STATUS_OPTIONS = [
  { label: "正常", value: "0" },
  { label: "停用", value: "1" },
]

const initialValues: PostFormValues = {
  postSort: 0,
  status: "0",
  remark: "",
  companyType: "platform",
}

function asOptionValue(value?: string | number, fallback = "0") {
  return value == null || value === "" ? fallback : `${value}`
}

function toLazyDeptNodes(list: DeptTreeNode[] = []): DeptTreeNode[] {
  return markLazyChildren(list as unknown as Array<Record<string, unknown>>, { idKey: "deptId" }) as unknown as DeptTreeNode[]
}

async function loadDeptChildren(parentId: string | number, org?: Record<string, unknown>) {
  const data = await api.getDepts({ lazy: true, parentId, status: "0", ...org })
  return toLazyDeptNodes(Array.isArray(data) ? (data as unknown as DeptTreeNode[]) : [])
}

function mapDetailToForm(data?: PostDetail): PostFormValues {
  return {
    postName: data?.postName,
    postCode: data?.postCode,
    deptId: data?.deptId != null && data.deptId !== "" ? String(data.deptId) : undefined,
    deptName: data?.deptName,
    postSort: data?.postSort ?? 0,
    status: asOptionValue(data?.status, "0"),
    remark: data?.remark ?? "",
    companyType: data?.companyType || "platform",
    companyId: data?.companyId != null && data.companyId !== "" ? String(data.companyId) : undefined,
  }
}

export type { AddPostProps } from "@/interface"

export default function AddPost(props: AddPostProps) {
  const { visible, title, postId, onClose } = props
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [deptTree, setDeptTree] = useState<DeptTreeNode[]>([])
  const [companyOptions, setCompanyOptions] = useState<OptionItem[]>([])
  const isEdit = Boolean(postId) && title.includes("修改")
  const loginOrgType = String(useSelector((s: RootState) => s.user.userInfo.companyType) ?? "platform")
  const platform = isPlatformOperator(loginOrgType)
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const watchedDeptId = Form.useWatch("deptId", form) as string | undefined
  const deptLoadedKey = useRef("")
  const showCompany = platform && (companyType === "customer" || companyType === "carrier")
  const scopeQuery = orgScopeQuery(platform, companyType, selectedOrgId)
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
              label: "公司名称",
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
        label: "岗位名称",
        name: "postName",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入岗位名称" }],
        component: <InputText clearable placeholder="请输入岗位名称" />,
      },
      {
        label: "岗位编码",
        name: "postCode",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入岗位编码" }],
        component: <InputText clearable placeholder="请输入岗位编码" />,
      },
      {
        label: "归属部门",
        name: "deptName",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请选择归属部门" }],
        component: (
          <LazyNameTreeSelect
            key={`${companyType}-${selectedOrgId ?? ""}`}
            nodeId={watchedDeptId}
            onNodeId={(id) => form.setFieldsValue({ deptId: id })}
            data={deptTree as never}
            idKey="deptId"
            nameKey="deptName"
            loadChildren={(id) => loadDeptChildren(id, scopeQuery ?? undefined)}
            disabled={showCompany && !selectedOrgId}
            placeholder={showCompany && !selectedOrgId ? "请先选择公司" : "请选择归属部门"}
            onPopupVisibleChange={(open) => {
              if (!open || !scopeQuery) return
              const key = JSON.stringify(scopeQuery)
              if (deptLoadedKey.current === key && deptTree.length) return
              void loadDeptChildren(0, scopeQuery).then((list) => {
                deptLoadedKey.current = key
                setDeptTree(list)
              })
            }}
          />
        ),
      },
      {
        label: "岗位顺序",
        name: "postSort",
        colProps: { span: 12 },
        rules: [{ required: true, message: "请输入岗位顺序" }],
        component: <InputNumber min={0} theme="normal" className="w-full" placeholder="请输入岗位顺序" />,
      },
      {
        label: "岗位状态",
        name: "status",
        colProps: { span: 12 },
        component: <Radio.Group options={STATUS_OPTIONS} />,
      },
      {
        label: "备注",
        name: "remark",
        colProps: { span: 12 },
        component: <InputText textarea maxlength={200} placeholder="备注" autosize={{ minRows: 3, maxRows: 5 }} />,
      },
    ],
    [companyOptions, companyType, deptTree, form, isEdit, platform, scopeQuery, selectedOrgId, showCompany, watchedDeptId],
  )

  useEffect(() => {
    if (!visible) return
    const init = async () => {
      setLoading(true)
      try {
        form.reset()
        form.setFieldsValue({ ...initialValues })
        setDeptTree([])
        deptLoadedKey.current = ""
        if (!isEdit || !postId) return
        const data = await api.getPostDetail({ postId })
        form.setFieldsValue(mapDetailToForm(data || {}))
      } finally {
        setLoading(false)
      }
    }
    void init()
  }, [visible, postId, isEdit, form])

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
    form.setFieldsValue({ companyId: undefined, deptId: undefined, deptName: undefined })
    setDeptTree([])
    deptLoadedKey.current = ""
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
    setSubmitting(true)
    try {
      const values = form.getFieldsValue(true) as PostFormValues
      const payload: Record<string, unknown> = {
        ...(isEdit && postId ? { postId } : {}),
        postName: values.postName,
        postCode: values.postCode?.trim(),
        deptId: values.deptId,
        deptName: values.deptName,
        postSort: values.postSort ?? 0,
        status: values.status ?? "0",
        remark: values.remark ?? "",
      }
      if (isEdit) {
        await api.updatePost(payload)
      } else {
        await api.insertPost(payload)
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
      width={520}
      confirmLoading={submitting}
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <div className={loading ? "pointer-events-none opacity-60" : undefined}>
        <BasicForm form={form} formConfig={formConfig} labelWidth={90} gutter={[16, 0]} reserveErrorSpace />
      </div>
    </BasicDialog>
  )
}
