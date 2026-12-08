import type { CascaderProps } from "tdesign-react"
import type { VehicleRow } from "@/interface"
import { VEHICLE_LENGTH_OPTIONS, VEHICLE_TYPE_OPTIONS } from "@/pages/resource/constants"
import { DISPATCH_VEHICLE_LENGTH_OPTIONS, DISPATCH_VEHICLE_TYPE_OPTIONS } from "../constants"

/** 调度级联选项节点 */
export type CascadeOption = NonNullable<CascaderProps["options"]>[number]

/** 指派级联叶子车辆元数据（绑定司机是否空闲） */
export type VehicleCascadeMeta = {
  vehicle: VehicleRow
  boundDriverFree: boolean
}

/**
 * 绑定司机状态为 0 才是空闲
 *
 * @param status 司机状态码
 * @returns 是否空闲
 */
function isIdleDriver(status?: string | number) {
  return status === "0" || status === 0
}

/**
 * 车辆绑定司机是否空闲（状态为空闲且未被运单占用）
 *
 * @param vehicle 车辆行
 * @param occupiedDriverIds 已被占用的司机 id 集合
 * @returns 绑定司机是否可选
 */
export function isBoundDriverFree(vehicle: VehicleRow, occupiedDriverIds: ReadonlySet<string>) {
  const boundId = vehicle.driverId
  if (boundId == null || boundId === "") return false
  if (!isIdleDriver(vehicle.driverStatus)) return false
  return !occupiedDriverIds.has(`${boundId}`)
}

/**
 * 按下拉选项顺序排序字符串列表
 *
 * @param values 待排序值
 * @param options 选项定义
 * @returns 排序后的新数组
 */

function sortByOptionOrder(values: string[], options: Array<{ value: string }>) {
  const rank = new Map(options.map((item, index) => [item.value, index]))
  return [...values].sort((a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999) || a.localeCompare(b, "zh-CN"))
}

/**
 * 社会抢单：车型 → 车长
 *
 * @returns 车型→车长二级级联
 */
export function buildGrabCascadeOptions(): CascadeOption[] {
  return DISPATCH_VEHICLE_TYPE_OPTIONS.map((type) => ({
    label: type.label,
    value: `${type.value}`,
    children: DISPATCH_VEHICLE_LENGTH_OPTIONS.map((length) => ({
      label: length.label,
      value: `${length.value}`,
    })),
  }))
}

/**
 * 指派级联叶子节点展示文案
 *
 * @param vehicle 车辆行
 * @param boundDriverFree 绑定司机是否空闲
 * @returns 级联叶子 label
 */

function leafLabel(vehicle: VehicleRow, boundDriverFree: boolean) {
  const plateText = vehicle.plateNo?.trim()
  const plate = plateText || `车辆${vehicle?.vehicleId}`
  const driver = vehicle.driverName?.trim()
  if (!driver) return `未绑定司机（${plate}）`
  if (boundDriverFree) return `${driver}（${plate}）`
  return `${driver}（忙碌 · ${plate}）`
}

/**
 * 指派本公司司机：车型 → 车长 → 司机名称（叶子挂空闲车辆）。
 * 绑定司机空闲时叶子带上该司机；忙碌或未绑定仍可选该车，再另选本趟司机。
 *
 * @param vehicles 空闲车辆列表
 * @param occupiedDriverIds 运单占用的司机 id
 * @returns 级联 options 与车辆元数据 Map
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
    metaByVehicleId.set(`${vehicle.vehicleId}`, { vehicle, boundDriverFree })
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
          return `${a.driverName ?? a.plateNo ?? ""}`.localeCompare(`${b.driverName ?? b.plateNo ?? ""}`, "zh-CN")
        })
        return {
          label: length,
          value: length,
          children: list.map((vehicle) => {
            const boundDriverFree = isBoundDriverFree(vehicle, occupiedDriverIds)
            return {
              label: leafLabel(vehicle, boundDriverFree),
              value: `${vehicle.vehicleId}`,
            }
          }),
        }
      }),
    }
  })

  return { options, metaByVehicleId }
}

/**
 * 指派级联已选结果的展示文案：车型 / 车长 / 司机或车牌
 *
 * @param row 已选车型/车长/司机或车牌
 * @returns 展示用拼接文案
 */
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
