import { Form, type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import api from "@/api"
import PaginationSelect from "@/components/PaginationSelect"

type CarrierCompanySelectProps = Omit<SelectProps, "options" | "onChange"> & {
  /** 用于写入 companyId / companyName，以及回显公司名 */
  form: FormInstanceFunctions
  /** 是否同步写入 companyName，默认 true */
  syncName?: boolean
}

type CarrierRow = { carrierId: string | number; carrierName?: string }

/** 承运商公司分页下拉：内部 watch companyName，避免外层 formConfig 随选中项重建 */
export default function CarrierCompanySelect({
  form,
  syncName = true,
  placeholder = "请选择",
  ...selectProps
}: CarrierCompanySelectProps) {
  const companyName = Form.useWatch("companyName", form) as string | undefined

  return (
    <PaginationSelect<CarrierRow, "carrierId">
      {...selectProps}
      request={(params) => api.carrierPageQuery<CarrierRow>({ ...params, status: "0" })}
      labelKey="carrierName"
      valueKey="carrierId"
      idKey="carrierId"
      selectedLabel={syncName ? companyName : undefined}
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
