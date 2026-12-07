import { memo, useMemo, useRef } from "react"
import { Cascader, type SelectProps } from "tdesign-react"
import type { DispatchCargoRow } from "../constants"
import PaginationSelect from "@/components/PaginationSelect"
import { DriverRow } from "@/interface"
import { availableDrivers } from "@/api/order"
import {
  buildGrabCascadeOptions,
  formatAssignCascadeDisplay,
  type CascadeOption,
  type VehicleCascadeMeta,
} from "./vehicleCascade"

type VehicleAssignCellProps = {
  rowId: string | number
  row: DispatchCargoRow
  options: CascadeOption[]
  metaByVehicleId: Map<string, VehicleCascadeMeta>
  driverLocked?: boolean
  sharedTip?: string
  onCommit: (rowId: string | number, patch: Partial<DispatchCargoRow>) => void
}

/**
 * 清空指派行的车辆与司机字段
 *
 * @returns 待合并的清空 patch
 */

function clearTripPatch(): Partial<DispatchCargoRow> {
  return {
    vehicleId: undefined,
    vehicleName: undefined,
    plateNo: undefined,
    vehicleType: undefined,
    vehicleLength: undefined,
    driverId: undefined,
    driverName: undefined,
    driverPhone: undefined,
  }
}

/**
 * 根据选中车辆生成指派行 patch
 *
 * @param meta 车辆级联叶子元数据
 * @returns 车辆/司机展示与 id 字段
 */

function patchFromVehicle(meta: VehicleCascadeMeta): Partial<DispatchCargoRow> {
  const { vehicle, boundDriverFree } = meta
  const display = formatAssignCascadeDisplay({
    vehicleType: vehicle.vehicleType,
    vehicleLength: vehicle.vehicleLength,
    driverName: boundDriverFree ? vehicle.driverName : undefined,
    plateNo: vehicle.plateNo,
  })
  return {
    vehicleId: vehicle.vehicleId,
    vehicleName: display,
    plateNo: vehicle.plateNo,
    vehicleType: vehicle.vehicleType,
    vehicleLength: vehicle.vehicleLength,
    driverId: boundDriverFree ? vehicle.driverId : undefined,
    driverName: boundDriverFree ? vehicle.driverName : undefined,
    driverPhone: boundDriverFree ? vehicle.driverPhone : undefined,
  }
}

/**
 * 指派模式：车型 → 车长 → 车辆/司机级联单元格
 *
 * @param props 行数据、级联选项与提交回调
 */
export const VehicleAssignCell = memo(function VehicleAssignCell(props: VehicleAssignCellProps) {
  const { rowId, row, options, metaByVehicleId, driverLocked, sharedTip, onCommit } = props
  const onCommitRef = useRef(onCommit)
  onCommitRef.current = onCommit

  /**
   * 指派级联当前选中路径
   *
   * @returns 车型/车长/车辆 id 数组
   */

  const cascadeValue = useMemo(() => {
    if (!row.vehicleId || !row.vehicleType || !row.vehicleLength) return undefined
    return [row.vehicleType, row.vehicleLength, String(row.vehicleId)]
  }, [row.vehicleId, row.vehicleType, row.vehicleLength])

  const needPickDriver = Boolean(row.vehicleId) && (row.driverId == null || row.driverId === "")

  return (
    <div className="dispatch-setup__assign-cell">
      <Cascader
        clearable
        filterable
        valueType="full"
        showAllLevels
        options={options}
        value={cascadeValue}
        placeholder="车型 / 车长 / 司机"
        popupProps={{ overlayInnerStyle: { width: 360 } }}
        onChange={(value) => {
          if (!Array.isArray(value) || value.length < 3) {
            onCommitRef.current(rowId, clearTripPatch())
            return
          }
          const vehicleId = String(value[2])
          const meta = metaByVehicleId.get(vehicleId)
          if (!meta) {
            onCommitRef.current(rowId, clearTripPatch())
            return
          }
          onCommitRef.current(rowId, patchFromVehicle(meta))
        }}
      />
      {needPickDriver ? (
        <TripDriverCell
          rowId={rowId}
          value={row.driverId}
          fallbackLabel={row.driverName}
          disabled={driverLocked}
          placeholder="绑定司机忙碌，请另选本趟司机"
          onCommit={onCommit}
        />
      ) : null}
      {sharedTip ? <div className="dispatch-setup__share-tip">{sharedTip}</div> : null}
    </div>
  )
})

type GrabVehicleCascaderProps = {
  rowId: string | number
  vehicleType?: string
  vehicleLength?: string
  onCommit: (rowId: string | number, patch: Record<string, string>) => void
}

const GRAB_OPTIONS = buildGrabCascadeOptions()

/**
 * 社会抢单：车型 → 车长级联选择
 *
 * @param props 行 id 与当前车型车长
 */
export const GrabVehicleCascader = memo(function GrabVehicleCascader(props: GrabVehicleCascaderProps) {
  const { rowId, vehicleType, vehicleLength, onCommit } = props
  const onCommitRef = useRef(onCommit)
  onCommitRef.current = onCommit
  const value = vehicleType && vehicleLength ? [vehicleType, vehicleLength] : undefined

  return (
    <Cascader
      clearable
      filterable
      valueType="full"
      showAllLevels
      options={GRAB_OPTIONS}
      value={value}
      placeholder="车型 / 车长"
      popupProps={{ overlayInnerStyle: { width: 280 } }}
      onChange={(next) => {
        if (!Array.isArray(next) || next.length < 2) {
          onCommitRef.current(rowId, { vehicleType: "不限", vehicleLength: "不限" })
          return
        }
        onCommitRef.current(rowId, {
          vehicleType: String(next[0]),
          vehicleLength: String(next[1]),
        })
      }}
    />
  )
})

type TripDriverCellProps = {
  rowId: string | number
  value?: string | number
  fallbackLabel?: string
  disabled?: boolean
  placeholder?: string
  selectProps?: SelectProps
  onCommit: (rowId: string | number, patch: Partial<DispatchCargoRow>) => void
}

/**
 * 本趟司机分页选择（绑定司机不可用时展示）
 *
 * @param props 当前司机值与提交回调
 */
export const TripDriverCell = memo(function TripDriverCell(props: TripDriverCellProps) {
  const { rowId, value, fallbackLabel, disabled, placeholder = "请选择本趟司机", selectProps, onCommit } = props
  const onCommitRef = useRef(onCommit)
  onCommitRef.current = onCommit
  return (
    <PaginationSelect<DriverRow, "driverId">
      {...selectProps}
      value={value}
      disabled={disabled}
      fallbackLabel={fallbackLabel}
      request={(params) => availableDrivers<DriverRow>(params)}
      labelKey="driverName"
      valueKey="driverId"
      idKey="driverId"
      placeholder={placeholder}
      getTextFieldValue={(nextValue, options) => {
        if (nextValue == null || nextValue === "") {
          onCommitRef.current(rowId, {
            driverId: undefined,
            driverName: undefined,
            driverPhone: undefined,
          })
          return
        }
        const opt = options.find((item) => item.value === nextValue || String(item.value) === String(nextValue))
        const driver = opt?.row
        if (!driver) return
        onCommitRef.current(rowId, {
          driverId: driver.driverId,
          driverName: driver.driverName,
          driverPhone: driver.phone,
        })
      }}
    />
  )
})

export default VehicleAssignCell
