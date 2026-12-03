import { createContext, memo, useRef } from "react"
import { SelectProps } from "tdesign-react"
import type { DispatchCargoRow } from "../constants"
import PaginationSelect from "@/components/PaginationSelect"
import { VehicleRow } from "@/interface"
import api from "@/api"

export type DriverSelectOption = { label: string; value: string | number }

export const DriverOptionsContext = createContext<DriverSelectOption[]>([])

type VehicleAssignCellProps = {
  selectProps?: SelectProps
  rowId: string | number
  value?: string | number
  onCommit: (rowId: string | number, patch: Partial<DispatchCargoRow>) => void
}

/**
 * 表格内司机选择：
 * - options 来自弹窗级 Context，多行共享、不重建 columns
 * - 弹层关闭后再提交，避免选一项就整表重渲
 */
const VehicleAssignCell = memo(function VehicleAssignCell(props: VehicleAssignCellProps) {
  const { rowId, selectProps, value, onCommit } = props
  const onCommitRef = useRef(onCommit)
  onCommitRef.current = onCommit
  return (
    <PaginationSelect<VehicleRow, "vehicleId">
      {...selectProps}
      value={value}
      request={(params) => api.vehiclePageQuery<VehicleRow>({ ...params, status: "0" })}
      labelKey={(row) => `${row?.vehicleType}-${row?.vehicleLength}-${row?.driverName}`}
      valueKey={(row) => `${row?.vehicleType}-${row?.vehicleLength}-${row?.driverName}`}
      idKey="vehicleId"
      placeholder="请选择车辆"
      getTextFieldValue={(nextValue, options) => {
        const opt = options.find((item) => item.value === nextValue)
        onCommitRef.current(rowId, {
          vehicleId: opt?.id,
          vehicleName: nextValue != null && nextValue !== "" ? String(nextValue) : undefined,
        })
      }}
    />
  )
})

export default VehicleAssignCell
