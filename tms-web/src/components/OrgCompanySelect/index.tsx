import { Form, type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import api from "@/api"
import PaginationSelect from "@/components/PaginationSelect"

type OrgType = "carrier" | "customer"

type OrgCompanySelectProps = Omit<SelectProps, "options" | "onChange"> & {
  form: FormInstanceFunctions
  orgType: OrgType
  /** 编辑回填时的公司名（无 companyName 字段时可传入） */
  seedLabel?: string
}

type CarrierRow = { carrierId: string; carrierName?: string }
type CustomerRow = { customerId: string; customerName?: string }

/** 组织公司分页下拉（承运商/客户），value 统一为 string，避免系统模块 id 类型不一致 */
export default function OrgCompanySelect({
  form,
  orgType,
  seedLabel,
  placeholder,
  ...selectProps
}: OrgCompanySelectProps) {
  const companyName = (Form.useWatch("companyName", form) as string | undefined) || seedLabel
  const isCarrier = orgType === "carrier"

  if (isCarrier) {
    return (
      <PaginationSelect<CarrierRow, "carrierId">
        key="carrier"
        {...selectProps}
        request={async (params) => {
          const data = await api.carrierPageQuery<{ carrierId: string | number; carrierName?: string }>({
            ...params,
            status: "0",
          })
          return {
            ...data,
            rows: (data?.rows ?? []).map((row) => ({
              carrierId: String(row.carrierId),
              carrierName: row.carrierName,
            })),
          }
        }}
        labelKey="carrierName"
        valueKey="carrierId"
        idKey="carrierId"
        selectedLabel={companyName}
        placeholder={placeholder ?? "请选择所属承运商"}
        getTextFieldValue={(value, options) => {
          const opt = options.find((item) => item.value === value)
          form.setFieldsValue({
            companyId: value != null && value !== "" ? String(value) : undefined,
            companyName: opt?.label,
          })
        }}
      />
    )
  }

  return (
    <PaginationSelect<CustomerRow, "customerId">
      key="customer"
      {...selectProps}
      request={async (params) => {
        const data = await api.customerPageQuery<{ customerId: string | number; customerName?: string }>({
          ...params,
          status: "0",
        })
        return {
          ...data,
          rows: (data?.rows ?? []).map((row) => ({
            customerId: String(row.customerId),
            customerName: row.customerName,
          })),
        }
      }}
      labelKey="customerName"
      valueKey="customerId"
      idKey="customerId"
      selectedLabel={companyName}
      placeholder={placeholder ?? "请选择所属客户"}
      getTextFieldValue={(value, options) => {
        const opt = options.find((item) => item.value === value)
        form.setFieldsValue({
          companyId: value != null && value !== "" ? String(value) : undefined,
          companyName: opt?.label,
        })
      }}
    />
  )
}
