import type { CascaderProps } from "tdesign-react"
import type { VehicleRow } from "@/interface"
import { DISPATCH_VEHICLE_LENGTH_OPTIONS, DISPATCH_VEHICLE_TYPE_OPTIONS } from "../constants"

/** 调度级联选项节点 */
export type CascadeOption = NonNullable<CascaderProps["options"]>[number]

/** 指派可选运力（空闲车 + 空闲绑定司机） */
export type AssignTripOption = {
  vehicle: VehicleRow
  driverId: string | number
  driverName: string
  driverPhone?: string
  plateNo: string
  vehicleType: string
  vehicleLength: string
  label: string
}

/** 指派级联叶子车辆元数据 */
export type VehicleCascadeMeta = {
  vehicle: VehicleRow
  boundDriverFree: boolean
  trip?: AssignTripOption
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
 * 车辆绑定司机是否空闲
 *
 * @param vehicle 车辆行
 * @returns 绑定司机是否可选
 */
export function isBoundDriverFree(vehicle: VehicleRow) {
  const boundId = vehicle.driverId
  if (boundId == null || boundId === "") return false
  return isIdleDriver(vehicle.driverStatus)
}

/**
 * 从空闲车辆列表筛出可直接指派的「司机+车」
 *
 * @param vehicles 空闲车辆
 * @returns 可指派运力列表
 */
export function buildAssignTripOptions(vehicles: VehicleRow[]): AssignTripOption[] {
  const list: AssignTripOption[] = []
  for (const vehicle of vehicles) {
    if (!isBoundDriverFree(vehicle)) continue
    if (vehicle.driverId == null || vehicle.driverId === "") continue
    const vehicleType = `${vehicle.vehicleType ?? ""}`.trim()
    const vehicleLength = `${vehicle.vehicleLength ?? ""}`.trim()
    const plateNo = vehicle.plateNo?.trim() || `车辆${vehicle.vehicleId}`
    const driverName = vehicle.driverName?.trim() || `司机${vehicle.driverId}`
    list.push({
      vehicle,
      driverId: vehicle.driverId,
      driverName,
      driverPhone: vehicle.driverPhone,
      plateNo,
      vehicleType,
      vehicleLength,
      label: `${driverName} · ${plateNo} · ${vehicleType || "-"}/${vehicleLength || "-"}`,
    })
  }
  return list.sort((a, b) => a.driverName.localeCompare(b.driverName, "zh-CN"))
}

/**
 * 按下拉选项顺序排序字符串列表；未命中字典的排后面
 *
 * @param values 待排序值
 * @param options 选项定义
 * @returns 排序后的新数组
 */
function sortByOptionOrder(values: string[], options: Array<{ value: string | number; label: string }>) {
  const rank = new Map(options.map((item, index) => [`${item.value}`, index]))
  return [...values].sort(
    (a, b) => (rank.get(a) ?? 999) - (rank.get(b) ?? 999) || a.localeCompare(b, "zh-CN"),
  )
}

/**
 * 社会抢单：车型 → 车长（字典全集，含不限）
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
 * 指派本公司司机：按实际空闲运力组「车型 → 车长 → 司机」级联
 *
 * @param trips 可指派运力
 * @returns 级联 options 与按车辆 id 索引的元数据
 */
export function buildAssignCascadeOptions(trips: AssignTripOption[]): {
  options: CascadeOption[]
  metaByVehicleId: Map<string, VehicleCascadeMeta>
} {
  const metaByVehicleId = new Map<string, VehicleCascadeMeta>()
  const typeMap = new Map<string, Map<string, AssignTripOption[]>>()

  for (const trip of trips) {
    const type = trip.vehicleType || "未填写车型"
    const length = trip.vehicleLength || "未填写车长"
    if (!typeMap.has(type)) typeMap.set(type, new Map())
    const lengthMap = typeMap.get(type)!
    if (!lengthMap.has(length)) lengthMap.set(length, [])
    lengthMap.get(length)!.push(trip)
    metaByVehicleId.set(`${trip.vehicle.vehicleId}`, {
      vehicle: trip.vehicle,
      boundDriverFree: true,
      trip,
    })
  }

  const typeValues = sortByOptionOrder([...typeMap.keys()], DISPATCH_VEHICLE_TYPE_OPTIONS)
  const options: CascadeOption[] = typeValues.map((type) => {
    const lengthMap = typeMap.get(type)!
    const lengthValues = sortByOptionOrder([...lengthMap.keys()], DISPATCH_VEHICLE_LENGTH_OPTIONS)
    return {
      label: type,
      value: type,
      children: lengthValues.map((length) => ({
        label: length,
        value: length,
        children: lengthMap.get(length)!.map((trip) => ({
          label: `${trip.driverName}（${trip.plateNo}）`,
          value: `${trip.vehicle.vehicleId}`,
        })),
      })),
    }
  })

  return { options, metaByVehicleId }
}

/**
 * 指派行展示文案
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

/**
 * 运力选项转为行 patch（绑定本趟司机 + 车辆）
 *
 * @param trip 可指派运力
 * @returns 表格行 patch
 */
export function patchFromAssignTrip(trip: AssignTripOption) {
  return patchFromVehicleRow(trip.vehicle)
}

/**
 * 车辆分页行转为调度 patch（本趟司机取车辆绑定司机）
 *
 * @param vehicle 车辆行（需含 driverId）
 * @returns 表格行 patch；缺司机时返回 null
 */
export function patchFromVehicleRow(vehicle: VehicleRow): Partial<DispatchCargoRowLike> | null {
  if (vehicle.driverId == null || vehicle.driverId === "") return null
  const plateNo = vehicle.plateNo?.trim() || `车辆${vehicle.vehicleId}`
  const driverName = vehicle.driverName?.trim() || `司机${vehicle.driverId}`
  const vehicleType = `${vehicle.vehicleType ?? ""}`.trim()
  const vehicleLength = `${vehicle.vehicleLength ?? ""}`.trim()
  return {
    vehicleId: vehicle.vehicleId,
    vehicleName: formatAssignCascadeDisplay({
      vehicleType,
      vehicleLength,
      driverName,
      plateNo,
    }),
    plateNo,
    vehicleType,
    vehicleLength,
    driverId: vehicle.driverId,
    driverName,
    driverPhone: vehicle.driverPhone,
  }
}

/** 与 DispatchCargoRow 对齐的最小 patch 形状，避免循环依赖 */
type DispatchCargoRowLike = {
  vehicleId?: string | number
  vehicleName?: string
  plateNo?: string
  vehicleType?: string
  vehicleLength?: string
  driverId?: string | number
  driverName?: string
  driverPhone?: string
}

/**
 * 清空指派行的车辆与司机字段
 *
 * @returns 待合并的清空 patch
 */
export function clearTripPatch() {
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
