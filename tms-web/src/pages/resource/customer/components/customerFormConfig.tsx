import { Form, InputNumber, Select, type FormInstanceFunctions } from "tdesign-react"
import AreaCascader from "@/components/AreaCascader"
import InputText from "@/components/InputText"
import type { CustomerDetail, CustomerFormValues, FormConfig } from "@/interface"
import { pickFormValues, type SetFormValuesEntry } from "@/utils/form"
import FileUrlUpload from "../../components/FileUrlUpload"
import {
  COOP_STATUS_OPTIONS,
  CUSTOMER_LEVEL_OPTIONS,
  CUSTOMER_SOURCE_OPTIONS,
  CUSTOMER_TAG_OPTIONS,
  INDUSTRY_OPTIONS,
} from "../../constants"
import {
  buildFinanceBankFormConfig,
  createInitialValues,
  financeBankInitialValues,
  joinCsv,
  mapContactFormValues,
  mapFinanceBankFormValues,
  requiredRules,
  splitCsv,
  withReadonly,
} from "../../formShared"

export type CustomerFormModel = Omit<CustomerFormValues, "customerTags" | "region"> & {
  customerTags?: string[]
  region?: string[]
}

const CUSTOMER_BASIC_FIELDS = [
  "customerName",
  "shortName",
  "industry",
  "customerLevel",
  "customerTags",
  "status",
  "customerSource",
  "salesUserName",
  "region",
  "companyAddress",
  "businessLicenseNo",
  "businessLicenseUrl",
  "remark",
] as const

const CUSTOMER_FINANCE_EXTRA_FIELDS = ["creditLimit", "payPeriodDays"] as const
const customerFinanceExtraInitialValues = createInitialValues(CUSTOMER_FINANCE_EXTRA_FIELDS)

/** 基础信息分区初始值 */
export const customerBasicInitialValues = createInitialValues(CUSTOMER_BASIC_FIELDS, {
  status: "0",
  customerLevel: "normal",
})

/** 结算与财务分区初始值 */
export const customerFinanceInitialValues = {
  ...financeBankInitialValues,
  ...customerFinanceExtraInitialValues,
}

/**
 * 账期天数：内部 watch settleType
 */
export function PayPeriodDaysInput({
  form,
  readonly = false,
}: {
  form: FormInstanceFunctions
  readonly?: boolean
}) {
  const settleType = Form.useWatch("settleType", form)
  return (
    <InputNumber
      theme="normal"
      min={1}
      className="w-full"
      placeholder="请输入账期天数"
      disabled={readonly || settleType !== "period"}
    />
  )
}

/**
 * 基础信息分区回填
 *
 * @param data 详情接口返回
 */
export function mapCustomerBasicFormValues(data?: CustomerDetail) {
  const next = pickFormValues(customerBasicInitialValues, data, { skip: ["region", "customerTags"] })
  next.region = splitCsv(data?.region)
  next.customerTags = splitCsv(data?.customerTags)
  next.status = `${next.status ?? "0"}`
  return next
}

/**
 * 结算与财务分区回填
 *
 * @param data 详情接口返回
 */
export function mapCustomerFinanceFormValues(data?: CustomerDetail) {
  return {
    ...mapFinanceBankFormValues(data),
    ...pickFormValues(customerFinanceExtraInitialValues, data),
  }
}

/**
 * 组装各分区表单的 setFormsValues 条目（无 data 时仅写入有默认值的分区）
 *
 * @param forms 分区表单实例
 * @param data 详情数据；缺省为新增初始值
 */
export function getCustomerFormValueEntries(
  forms: {
    basic: SetFormValuesEntry["form"]
    contact: SetFormValuesEntry["form"]
    finance: SetFormValuesEntry["form"]
  },
  data?: CustomerDetail | null,
): SetFormValuesEntry[] {
  if (data) {
    return [
      { form: forms.basic, values: mapCustomerBasicFormValues(data) },
      { form: forms.contact, values: mapContactFormValues(data) },
      { form: forms.finance, values: mapCustomerFinanceFormValues(data) },
    ]
  }
  return [
    { form: forms.basic, values: customerBasicInitialValues },
    { form: forms.finance, values: customerFinanceInitialValues },
  ]
}

/**
 * 组装客户提交 payload
 *
 * @param values 表单值
 * @param customerId 编辑时的主键
 * @returns 提交体
 */
export function buildCustomerPayload(values: CustomerFormModel, customerId?: string) {
  return {
    ...(customerId ? { customerId } : {}),
    ...values,
    region: joinCsv(values.region),
    customerTags: joinCsv(values.customerTags),
    creditLimit: values.creditLimit ?? null,
    payPeriodDays: values.settleType === "period" ? (values.payPeriodDays ?? null) : null,
  } as Record<string, unknown>
}

/**
 * 基础信息表单字段
 *
 * @param readonly 详情页只读
 */
export function buildCustomerBasicFormConfig(readonly = false): FormConfig[] {
  return [
    {
      label: "客户名称",
      name: "customerName",
      rules: requiredRules("请输入客户名称", readonly),
      component: withReadonly(<InputText clearable placeholder="请输入客户名称" />, readonly),
    },
    {
      label: "客户简称",
      name: "shortName",
      component: withReadonly(<InputText clearable placeholder="请输入客户简称" />, readonly),
    },
    {
      label: "所属行业",
      name: "industry",
      component: withReadonly(
        <Select clearable filterable options={INDUSTRY_OPTIONS} placeholder="请选择所属行业" />,
        readonly,
      ),
    },
    {
      label: "客户级别",
      name: "customerLevel",
      rules: requiredRules("请选择客户级别", readonly),
      component: withReadonly(<Select options={CUSTOMER_LEVEL_OPTIONS} placeholder="请选择客户级别" />, readonly),
    },
    {
      label: "客户标签",
      name: "customerTags",
      component: withReadonly(
        <Select multiple clearable filterable options={CUSTOMER_TAG_OPTIONS} placeholder="请选择客户标签" />,
        readonly,
      ),
    },
    {
      label: "合作状态",
      name: "status",
      rules: requiredRules("请选择合作状态", readonly),
      component: withReadonly(<Select options={COOP_STATUS_OPTIONS} placeholder="请选择合作状态" />, readonly),
    },
    {
      label: "客户来源",
      name: "customerSource",
      component: withReadonly(
        <Select clearable options={CUSTOMER_SOURCE_OPTIONS} placeholder="请选择客户来源" />,
        readonly,
      ),
    },
    {
      label: "业务员",
      name: "salesUserName",
      component: withReadonly(<InputText clearable placeholder="请输入业务员" />, readonly),
    },
    {
      label: "所在区域",
      name: "region",
      component: withReadonly(<AreaCascader placeholder="请选择所在区域" />, readonly),
    },
    {
      label: "营业执照号",
      name: "businessLicenseNo",
      component: withReadonly(<InputText clearable placeholder="请输入营业执照号" />, readonly),
    },
    {
      label: "营业执照",
      name: "businessLicenseUrl",
      colProps: { span: 12 },
      component: withReadonly(<FileUrlUpload theme="image" tip="上传营业执照正面照" />, readonly),
    },
    {
      label: "公司地址",
      name: "companyAddress",
      colProps: { span: 12 },
      component: withReadonly(<InputText clearable placeholder="请输入公司地址" />, readonly),
    },
    {
      label: "备注信息",
      name: "remark",
      colProps: { span: 12 },
      component: withReadonly(
        <InputText textarea maxlength={500} autosize={{ minRows: 2, maxRows: 4 }} placeholder="请输入备注" />,
        readonly,
      ),
    },
  ]
}

/**
 * 结算与财务（含信用额度 / 账期）
 *
 * @param financeForm 财务表单实例（账期联动）
 * @param readonly 详情页只读
 */
export function buildCustomerFinanceFormConfig(
  financeForm: FormInstanceFunctions,
  readonly = false,
): FormConfig[] {
  const bankFields = buildFinanceBankFormConfig(readonly)
  const [settleField, ...restBankFields] = bankFields
  return [
    settleField,
    {
      label: "信用额度",
      name: "creditLimit",
      component: withReadonly(
        <InputNumber theme="normal" min={0} decimalPlaces={2} className="w-full" placeholder="请输入信用额度" />,
        readonly,
      ),
    },
    {
      label: "账期天数",
      name: "payPeriodDays",
      rules: readonly
        ? undefined
        : [
            {
              validator: (val: unknown) => {
                if (financeForm.getFieldValue("settleType") !== "period") return true
                if (val == null || val === "") {
                  return { result: false, message: "账期结算请填写账期天数", type: "error" as const }
                }
                return true
              },
            },
          ],
      component: <PayPeriodDaysInput form={financeForm} readonly={readonly} />,
    },
    ...restBankFields,
  ]
}
