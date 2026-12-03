import { type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import api from "@/api"
import PaginationSelect from "@/components/PaginationSelect"

type DriverBindSelectProps = Omit<SelectProps, "options" | "onChange"> & {
  form: FormInstanceFunctions
}

type DriverRow = { driverId: string | number; driverName?: string; phone?: string }

/** 绑定司机分页下拉 */
export default function DriverBindSelect({ form, placeholder = "请选择", ...selectProps }: DriverBindSelectProps) {
  return (
    <PaginationSelect<DriverRow, "driverId">
      {...selectProps}
      request={(params) => api.driverPageQuery<DriverRow>({ ...params, status: "0" })}
      labelKey="driverName"
      valueKey="driverId"
      idKey="driverId"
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
