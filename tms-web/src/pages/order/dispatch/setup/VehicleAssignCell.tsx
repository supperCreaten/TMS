import { memo, useRef } from "react"
import { Cascader } from "tdesign-react"
import type { DispatchCargoRow } from "../constants"
import { buildGrabCascadeOptions } from "./vehicleCascade"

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
          vehicleType: `${next[0]}`,
          vehicleLength: `${next[1]}`,
        })
      }}
    />
  )
})

export type { DispatchCargoRow }
