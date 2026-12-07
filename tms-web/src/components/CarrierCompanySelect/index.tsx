import { type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import { carrierPageQuery } from "@/api/carrier"
import PaginationSelect from "@/components/PaginationSelect"

type CarrierCompanySelectProps = Omit<SelectProps, "options" | "onChange"> & {
  /** 用于写入 companyId / companyName */
  form: FormInstanceFunctions
  /** 是否同步写入 companyName，默认 true */
  syncName?: boolean
}

type CarrierRow = { carrierId: string | number; carrierName?: string }

/**
 * 承运商公司分页下拉，选中后写入表单的 companyId，可选同步 companyName。
 *
 * @param props 表单实例、是否同步名称及 Select 透传属性
 * @returns 分页 Select
 */
export default function CarrierCompanySelect({
  form,
  syncName = true,
  placeholder = "请选择",
  ...selectProps
}: CarrierCompanySelectProps) {
  return (
    <PaginationSelect<CarrierRow, "carrierId">
      {...selectProps}
      request={(params) => carrierPageQuery<CarrierRow>({ ...params, status: "0" })}
      labelKey="carrierName"
      valueKey="carrierId"
      idKey="carrierId"
      placeholder={placeholder}
      getTextFieldValue={(value, options) => {
        const opt = options.find((item) => item.value === value)
        form.setFieldsValue({
          companyId: value ?? undefined,
          ...(syncName ? { companyName: opt?.label } : {}),
        })
      }}
    />
  )
}
