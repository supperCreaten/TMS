import { cloneElement, isValidElement, type ReactElement, type ReactNode } from "react"
import { Select, type FormInstanceFunctions } from "tdesign-react"
import BasicForm from "@/components/BasicForm"
import InputText from "@/components/InputText"
import LayoutTitle from "@/components/LayoutTitle"
import type { FormConfig } from "@/interface"
import { pickFormValues } from "@/utils/form"
import { MOBILE_RULES, SETTLE_TYPE_OPTIONS } from "./constants"

/**
 * 逗号分隔字符串或数组统一为字符串数组
 *
 * @param value 后端字段或表单值
 * @returns 拆分后的数组
 */
export function splitCsv(value?: string | string[]) {
  if (Array.isArray(value)) return value
  if (!value) return undefined
  return value.split(",").filter(Boolean)
}

/**
 * 字符串数组转为逗号分隔提交值
 *
 * @param value 标签等多选值
 * @returns 逗号拼接字符串
 */
export function joinCsv(value?: string[]) {
  if (!value?.length) return undefined
  return value.join(",")
}

/**
 * 按字段列表生成初始值对象（undefined + 默认值）
 *
 * @param fields 字段名列表
 * @param defaults 默认值
 */
export function createInitialValues<T extends string>(
  fields: readonly T[],
  defaults: Partial<Record<T, unknown>> = {},
) {
  return {
    ...Object.fromEntries(fields.map((key) => [key, undefined])),
    ...defaults,
  } as Record<T, unknown>
}

const CONTACT_FIELDS = [
  "contactName",
  "contactPhone",
  "contactDept",
  "contactTitle",
  "contactEmail",
  "contactWechat",
] as const

/** 联系人分区初始值 */
export const contactInitialValues = createInitialValues(CONTACT_FIELDS)

const FINANCE_BANK_FIELDS = [
  "settleType",
  "invoiceTitle",
  "taxNo",
  "bankName",
  "bankAccountName",
  "bankAccountNo",
] as const

/** 结算财务共有字段初始值 */
export const financeBankInitialValues = createInitialValues(FINANCE_BANK_FIELDS, {
  settleType: "monthly",
})

/**
 * 联系人分区：pickFormValues 回填
 *
 * @param data 详情数据
 */
export function mapContactFormValues(data?: object | null) {
  return pickFormValues(contactInitialValues, data)
}

/**
 * 结算财务共有字段：pickFormValues 回填
 *
 * @param data 详情数据
 */
export function mapFinanceBankFormValues(data?: object | null) {
  return pickFormValues(financeBankInitialValues, data)
}

/**
 * 只读态给表单控件追加 disabled
 *
 * @param node 原控件
 * @param readonly 是否只读
 * @returns 处理后的控件
 */
export function withReadonly(node: ReactNode, readonly: boolean): ReactNode {
  if (!readonly || !isValidElement(node)) return node
  return cloneElement(node as ReactElement<{ disabled?: boolean }>, { disabled: true })
}

/**
 * 必填规则：只读态不下发 rules
 *
 * @param message 校验文案
 * @param readonly 是否只读
 */
export function requiredRules(message: string, readonly = false) {
  return readonly ? undefined : [{ required: true, message }]
}

export type ResourceFormSection = {
  title: string
  form: FormInstanceFunctions
  formConfig: FormConfig[]
}

/**
 * 客户 / 承运商共用的分区表单布局
 *
 * @param props 分区列表与 labelWidth
 */
export function ResourceFormSections(props: { sections: ResourceFormSection[]; labelWidth: number }) {
  const { sections, labelWidth } = props
  return (
    <div className="flex flex-col gap-3">
      {sections.map((section) => (
        <LayoutTitle
          key={section.title}
          title={section.title}
          className="rounded-none bg-transparent"
          isbodyPPadding="none"
        >
          <BasicForm
            form={section.form}
            formConfig={section.formConfig}
            labelWidth={labelWidth}
            gutter={[16, 0]}
            reserveErrorSpace
          />
        </LayoutTitle>
      ))}
    </div>
  )
}

/**
 * 联系人信息表单字段（客户 / 承运商共用）
 *
 * @param readonly 详情页只读
 * @returns 联系人表单项
 */
export function buildContactFormConfig(readonly = false): FormConfig[] {
  return [
    {
      label: "联系人姓名",
      name: "contactName",
      rules: requiredRules("请输入联系人姓名", readonly),
      component: withReadonly(<InputText clearable placeholder="请输入联系人姓名" />, readonly),
    },
    {
      label: "手机号码",
      name: "contactPhone",
      rules: readonly ? undefined : MOBILE_RULES,
      component: withReadonly(<InputText clearable maxlength={11} placeholder="请输入手机号码" />, readonly),
    },
    {
      label: "所在部门",
      name: "contactDept",
      component: withReadonly(<InputText clearable placeholder="请输入所在部门" />, readonly),
    },
    {
      label: "职位/职务",
      name: "contactTitle",
      component: withReadonly(<InputText clearable placeholder="请输入职位/职务" />, readonly),
    },
    {
      label: "邮箱",
      name: "contactEmail",
      component: withReadonly(<InputText clearable placeholder="请输入邮箱" />, readonly),
    },
    {
      label: "微信",
      name: "contactWechat",
      component: withReadonly(<InputText clearable placeholder="请输入微信号" />, readonly),
    },
  ]
}

/**
 * 结算与财务共有字段（结算方式 + 发票银行）
 *
 * @param readonly 详情页只读
 * @returns 财务共有表单项
 */
export function buildFinanceBankFormConfig(readonly = false): FormConfig[] {
  return [
    {
      label: "结算方式",
      name: "settleType",
      rules: requiredRules("请选择结算方式", readonly),
      component: withReadonly(<Select options={SETTLE_TYPE_OPTIONS} placeholder="请选择结算方式" />, readonly),
    },
    {
      label: "发票抬头",
      name: "invoiceTitle",
      rules: requiredRules("请输入发票抬头", readonly),
      component: withReadonly(<InputText clearable placeholder="请输入发票抬头" />, readonly),
    },
    {
      label: "纳税人识别号",
      name: "taxNo",
      component: withReadonly(<InputText clearable placeholder="请输入纳税人识别号" />, readonly),
    },
    {
      label: "开户行",
      name: "bankName",
      component: withReadonly(<InputText clearable placeholder="请输入开户行" />, readonly),
    },
    {
      label: "开户名称",
      name: "bankAccountName",
      component: withReadonly(<InputText clearable placeholder="请输入开户名称" />, readonly),
    },
    {
      label: "银行账号",
      name: "bankAccountNo",
      component: withReadonly(<InputText clearable placeholder="请输入银行账号" />, readonly),
    },
  ]
}
