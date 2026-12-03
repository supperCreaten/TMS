import { Form, type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import api from "@/api"
import PaginationSelect from "@/components/PaginationSelect"

type DriverBindSelectProps = Omit<SelectProps, "options" | "onChange"> & {
  form: FormInstanceFunctions
}

type DriverRow = { driverId: string | number; driverName?: string; phone?: string }

/** 绑定司机分页下拉：内部 watch driverName，避免外层 formConfig 重建 */
export default function DriverBindSelect({ form, placeholder = "请选择", ...selectProps }: DriverBindSelectProps) {
  const driverName = Form.useWatch("driverName", form) as string | undefined

  return (
    <PaginationSelect<DriverRow, "driverId">
      {...selectProps}
      request={(params) => api.driverPageQuery<DriverRow>({ ...params, status: "0" })}
      labelKey="driverName"
      valueKey="driverId"
      idKey="driverId"
      selectedLabel={driverName}
      placeholder={placeholder}
      getTextFieldValue={(value, options) => {
        const opt = options.find((item) => item.value === value)
        form.setFieldsValue({
          driverId: value ?? undefined,
          driverName: opt?.label,
        })
      }}
    />
  )
}
