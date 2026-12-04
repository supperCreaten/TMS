import type { CascaderProps } from "tdesign-react"
import type { VehicleRow } from "@/interface"
import { VEHICLE_LENGTH_OPTIONS, VEHICLE_TYPE_OPTIONS } from "@/pages/resource/constants"
import { DISPATCH_VEHICLE_LENGTH_OPTIONS, DISPATCH_VEHICLE_TYPE_OPTIONS } from "../constants"

export type CascadeOption = NonNullable<CascaderProps["options"]>[number]

export type VehicleCascadeMeta = {
  vehicle: VehicleRow
  boundDriverFree: boolean
}

/** 绑定司机状态为 0 才是空闲 */
function isIdleDriver(status?: string | number) {
  return status === "0" || status === 0
}

export function isBoundDriverFree(vehicle: VehicleRow, occupiedDriverIds: ReadonlySet<string>) {
  const boundId = vehicle.driverId
  if (boundId == null || boundId === "") return false
  if (!isIdleDriver(vehicle.driverStatus)) return false
  return !occupiedDriverIds.has(String(boundId))
}

function sortByOptionOrder(values: string[], options: Array<{ value: string }>) {
  const rank = new Map(options.map((item, index) => [item.value, index]))
  return [...values].sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999) || a.localeCompare(b, "zh-CN"))
}

/** 社会抢单：车型 → 车长 */
export function buildGrabCascadeOptions(): CascadeOption[] {
  return DISPATCH_VEHICLE_TYPE_OPTIONS.map((type) => ({
    label: type.label,
    value: String(type.value),
    children: DISPATCH_VEHICLE_LENGTH_OPTIONS.map((length) => ({
      label: length.label,
      value: String(length.value),
    })),
  }))
}

function leafLabel(vehicle: VehicleRow, boundDriverFree: boolean) {
  const plate = vehicle.plateNo?.trim() || `车辆${vehicle.vehicleId}`
  const driver = vehicle.driverName?.trim()
  if (!driver) return `未绑定司机（${plate}）`
  if (boundDriverFree) return `${driver}（${plate}）`
  return `${driver}（忙碌 · ${plate}）`
}

/**
 * 指派本公司司机：车型 → 车长 → 司机名称（叶子挂空闲车辆）。
 * 绑定司机空闲时叶子带上该司机；忙碌或未绑定仍可选该车，再另选本趟司机。
 */
export function buildAssignCascadeOptions(
  vehicles: VehicleRow[],
  occupiedDriverIds: ReadonlySet<string>,
): { options: CascadeOption[]; metaByVehicleId: Map<string, VehicleCascadeMeta> } {
  const metaByVehicleId = new Map<string, VehicleCascadeMeta>()
  const grouped = new Map<string, Map<string, VehicleRow[]>>()

  for (const vehicle of vehicles) {
    const type = vehicle.vehicleType?.trim()
    const length = vehicle.vehicleLength?.trim()
    if (!type || !length) continue
    const boundDriverFree = isBoundDriverFree(vehicle, occupiedDriverIds)
    metaByVehicleId.set(String(vehicle.vehicleId), { vehicle, boundDriverFree })
    if (!grouped.has(type)) grouped.set(type, new Map())
    const byLength = grouped.get(type)!
    if (!byLength.has(length)) byLength.set(length, [])
    byLength.get(length)!.push(vehicle)
  }

  const typeOrder = sortByOptionOrder([...grouped.keys()], VEHICLE_TYPE_OPTIONS)
  const options: CascadeOption[] = typeOrder.map((type) => {
    const byLength = grouped.get(type)!
    const lengthOrder = sortByOptionOrder([...byLength.keys()], VEHICLE_LENGTH_OPTIONS)
    return {
      label: type,
      value: type,
      children: lengthOrder.map((length) => {
        const list = [...byLength.get(length)!].sort((a, b) => {
          const aFree = isBoundDriverFree(a, occupiedDriverIds) ? 0 : 1
          const bFree = isBoundDriverFree(b, occupiedDriverIds) ? 0 : 1
          if (aFree !== bFree) return aFree - bFree
          return String(a.driverName || a.plateNo || "").localeCompare(String(b.driverName || b.plateNo || ""), "zh-CN")
        })
        return {
          label: length,
          value: length,
          children: list.map((vehicle) => {
            const boundDriverFree = isBoundDriverFree(vehicle, occupiedDriverIds)
            return {
              label: leafLabel(vehicle, boundDriverFree),
              value: String(vehicle.vehicleId),
            }
          }),
        }
      }),
    }
  })

  return { options, metaByVehicleId }
}

export function formatAssignCascadeDisplay(row: {
  vehicleType?: string
  vehicleLength?: string
  driverName?: string
  plateNo?: string
}) {
  const parts = [row.vehicleType, row.vehicleLength]
  if (row.driverName?.trim()) parts.push(row.driverName.trim())
  else if (row.plateNo?.trim()) parts.push(row.plateNo.trim())
  return parts.filter(Boolean).join(" / ")
}
