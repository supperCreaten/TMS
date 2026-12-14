import { DatePicker, Select, Switch } from "tdesign-react"
import AreaCascader from "@/components/AreaCascader"
import InputText from "@/components/InputText"
import type { CarrierDetail, CarrierFormValues, FormConfig } from "@/interface"
import { pickFormValues, type SetFormValuesEntry } from "@/utils/form"
import FileUrlUpload from "../../components/FileUrlUpload"
import { CARRIER_LEVEL_OPTIONS, CARRIER_TYPE_OPTIONS, COOP_STATUS_OPTIONS } from "../../constants"
import {
  createInitialValues,
  financeBankInitialValues,
  joinCsv,
  mapContactFormValues,
  mapFinanceBankFormValues,
  requiredRules,
  splitCsv,
  withReadonly,
} from "../../formShared"

export type CarrierFormModel = Omit<CarrierFormValues, "region" | "contractSigned"> & {
  region?: string[]
  contractSigned?: boolean | string
}

const CARRIER_BASIC_FIELDS = [
  "carrierName",
  "shortName",
  "legalPerson",
  "carrierType",
  "carrierLevel",
  "status",
  "taxRegNo",
  "region",
  "companyAddress",
  "companyEmail",
  "businessLicenseNo",
  "businessLicenseUrl",
  "roadPermitNo",
  "roadPermitUrl",
  "remark",
] as const

const CARRIER_CONTRACT_FIELDS = ["contractSigned", "contractExpireDate", "contractFileUrl"] as const

/** 基础信息分区初始值 */
export const carrierBasicInitialValues = createInitialValues(CARRIER_BASIC_FIELDS, {
  status: "0",
})

/** 合同信息分区初始值 */
export const carrierContractInitialValues = createInitialValues(CARRIER_CONTRACT_FIELDS, {
  contractSigned: true,
})

/**
 * 基础信息分区回填
 *
 * @param data 详情接口返回
 */
export function mapCarrierBasicFormValues(data?: CarrierDetail) {
  const next = pickFormValues(carrierBasicInitialValues, data, { skip: ["region"] })
  next.region = splitCsv(data?.region)
  next.status = `${next.status ?? "0"}`
  return next
}

/**
 * 合同信息分区回填
 *
 * @param data 详情接口返回
 */
export function mapCarrierContractFormValues(data?: CarrierDetail) {
  const next = pickFormValues(carrierContractInitialValues, data, { skip: ["contractSigned"] })
  next.contractSigned = data?.contractSigned == null || data?.contractSigned === "1"
  return next
}

/**
 * 组装各分区表单的 setFormsValues 条目（无 data 时仅写入有默认值的分区）
 *
 * @param forms 分区表单实例
 * @param data 详情数据；缺省为新增初始值
 */
export function getCarrierFormValueEntries(
  forms: {
    basic: SetFormValuesEntry["form"]
    contact: SetFormValuesEntry["form"]
    finance: SetFormValuesEntry["form"]
    contract: SetFormValuesEntry["form"]
  },
  data?: CarrierDetail | null,
): SetFormValuesEntry[] {
  if (data) {
    return [
      { form: forms.basic, values: mapCarrierBasicFormValues(data) },
      { form: forms.contact, values: mapContactFormValues(data) },
      { form: forms.finance, values: mapFinanceBankFormValues(data) },
      { form: forms.contract, values: mapCarrierContractFormValues(data) },
    ]
  }
  return [
    { form: forms.basic, values: carrierBasicInitialValues },
    { form: forms.finance, values: financeBankInitialValues },
    { form: forms.contract, values: carrierContractInitialValues },
  ]
}

/**
 * 组装承运商提交 payload
 *
 * @param values 表单值
 * @param carrierId 编辑时的主键
 * @returns 提交体
 */
export function buildCarrierPayload(values: CarrierFormModel, carrierId?: string) {
  const signed = values.contractSigned === true || values.contractSigned === "1"
  return {
    ...(carrierId ? { carrierId } : {}),
    ...values,
    region: joinCsv(values.region),
    contractSigned: signed ? "1" : "0",
    contractFileUrl: signed ? values.contractFileUrl : undefined,
    contractExpireDate: signed ? values.contractExpireDate : undefined,
  } as Record<string, unknown>
}

/**
 * 基础信息表单字段
 *
 * @param readonly 详情页只读
 */
export function buildCarrierBasicFormConfig(readonly = false): FormConfig[] {
  return [
    {
      label: "承运商名称",
      name: "carrierName",
      rules: requiredRules("请输入承运商名称", readonly),
      component: withReadonly(<InputText clearable placeholder="请输入承运商名称" />, readonly),
    },
    {
      label: "承运商简称",
      name: "shortName",
      component: withReadonly(<InputText clearable placeholder="请输入承运商简称" />, readonly),
    },
    {
      label: "法人姓名",
      name: "legalPerson",
      rules: requiredRules("请输入法人姓名", readonly),
      component: withReadonly(<InputText clearable placeholder="请输入法人姓名" />, readonly),
    },
    {
      label: "承运商类型",
      name: "carrierType",
      rules: requiredRules("请选择承运商类型", readonly),
      component: withReadonly(<Select options={CARRIER_TYPE_OPTIONS} placeholder="请选择承运商类型" />, readonly),
    },
    {
      label: "承运商评级",
      name: "carrierLevel",
      component: withReadonly(
        <Select clearable options={CARRIER_LEVEL_OPTIONS} placeholder="请选择评级" />,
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
      label: "税务登记号",
      name: "taxRegNo",
      component: withReadonly(<InputText clearable placeholder="请输入税务登记号" />, readonly),
    },
    {
      label: "所在区域",
      name: "region",
      component: withReadonly(<AreaCascader placeholder="请选择所在区域" />, readonly),
    },
    {
      label: "公司邮箱",
      name: "companyEmail",
      component: withReadonly(<InputText clearable placeholder="请输入公司邮箱" />, readonly),
    },
    {
      label: "营业执照号",
      name: "businessLicenseNo",
      component: withReadonly(<InputText clearable placeholder="请输入营业执照号" />, readonly),
    },
    {
      label: "道路运输许可证号",
      name: "roadPermitNo",
      component: withReadonly(<InputText clearable placeholder="请输入道路运输经营许可证号" />, readonly),
    },
    {
      label: "营业执照",
      name: "businessLicenseUrl",
      colProps: { span: 12 },
      component: withReadonly(<FileUrlUpload theme="image" tip="上传营业执照正面照" />, readonly),
    },
    {
      label: "道路运输许可证",
      name: "roadPermitUrl",
      colProps: { span: 12 },
      component: withReadonly(<FileUrlUpload theme="image" tip="上传道路运输经营许可证" />, readonly),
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
 * 合同信息表单字段
 *
 * @param readonly 详情页只读
 */
export function buildCarrierContractFormConfig(readonly = false): FormConfig[] {
  return [
    {
      label: "是否签订合同",
      name: "contractSigned",
      rules: requiredRules("请选择是否签订合同", readonly),
      component: withReadonly(<Switch label={["是", "否"]} />, readonly),
    },
    {
      label: "合同到期日",
      name: "contractExpireDate",
      component: withReadonly(
        <DatePicker
          clearable
          placeholder="请选择合同到期日"
          format="YYYY-MM-DD"
          valueType="YYYY-MM-DD"
          style={{ width: "100%" }}
        />,
        readonly,
      ),
    },
    {
      label: "合同附件",
      name: "contractFileUrl",
      colProps: { span: 12 },
      component: withReadonly(
        <FileUrlUpload accept=".pdf,.jpg,.jpeg,.png" tip="最大 50M，支持 PDF / JPG / PNG" theme="file" />,
        readonly,
      ),
    },
  ]
}
