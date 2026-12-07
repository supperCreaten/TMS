import { type FormInstanceFunctions, type SelectProps } from "tdesign-react"
import { driverPageQuery } from "@/api/driver"
import PaginationSelect from "@/components/PaginationSelect"

type DriverBindSelectProps = Omit<SelectProps, "options" | "onChange"> & {
  form: FormInstanceFunctions
}

type DriverRow = { driverId: string | number; driverName?: string; phone?: string }

/**
 * 绑定司机分页下拉，选中后同步 driverId 与 driverName 到表单。
 *
 * @param props 表单实例及 Select 透传属性
 * @returns 分页 Select
 */
export default function DriverBindSelect({ form, placeholder = "请选择", ...selectProps }: DriverBindSelectProps) {
  return (
    <PaginationSelect<DriverRow, "driverId">
      {...selectProps}
      request={(params) => driverPageQuery<DriverRow>({ ...params, status: "0" })}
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
