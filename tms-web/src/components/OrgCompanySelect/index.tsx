import { type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import { carrierPageQuery } from "@/api/carrier"
import { customerPageQuery } from "@/api/customer"
import PaginationSelect from "@/components/PaginationSelect"

type OrgType = "carrier" | "customer"

type OrgCompanySelectProps = Omit<SelectProps, "options" | "onChange"> & {
  form: FormInstanceFunctions
  orgType: OrgType
}

type CarrierRow = { carrierId: string; carrierName?: string }
type CustomerRow = { customerId: string; customerName?: string }

/**
 * 组织公司分页下拉（承运商/客户），选中后同步写入表单的 companyId / companyName。
 *
 * value 统一为 string，避免各模块 id 类型不一致。
 *
 * @param props 表单实例、组织类型及 Select 透传属性
 * @returns 分页 Select
 */
export default function OrgCompanySelect({
  form,
  orgType,
  placeholder,
  ...selectProps
}: OrgCompanySelectProps) {
  const isCarrier = orgType === "carrier"

  if (isCarrier) {
    return (
      <PaginationSelect<CarrierRow, "carrierId">
        key="carrier"
        {...selectProps}
        request={async (params) => {
          const data = await carrierPageQuery<{ carrierId: string | number; carrierName?: string }>({
            ...params,
            status: "0",
          })
          return {
            ...data,
            rows: (data?.rows ?? []).map((row) => ({
              carrierId: `${row?.carrierId ?? ""}`,
              carrierName: row?.carrierName,
            })),
          }
        }}
        labelKey="carrierName"
        valueKey="carrierId"
        idKey="carrierId"
        placeholder={placeholder ?? "请选择所属承运商"}
        getTextFieldValue={(value, options) => {
          const opt = options.find((item) => item.value === value)
          form.setFieldsValue({
            companyId: value != null && value !== "" ? `${value}` : undefined,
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
        const data = await customerPageQuery<{ customerId: string | number; customerName?: string }>({
          ...params,
          status: "0",
        })
        return {
          ...data,
          rows: (data?.rows ?? []).map((row) => ({
            customerId: `${row?.customerId ?? ""}`,
            customerName: row?.customerName,
          })),
        }
      }}
      labelKey="customerName"
      valueKey="customerId"
      idKey="customerId"
      placeholder={placeholder ?? "请选择所属客户"}
      getTextFieldValue={(value, options) => {
        const opt = options.find((item) => item.value === value)
        form.setFieldsValue({
          companyId: value != null && value !== "" ? `${value}` : undefined,
          companyName: opt?.label,
        })
      }}
    />
  )
}
