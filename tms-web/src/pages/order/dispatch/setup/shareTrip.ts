import type { DispatchCargoRow } from "../constants"

/**
 * 判断两个 id 是否相同（忽略空值）
 *
 * @param left 左值
 * @param right 右值
 * @returns 是否同一 id
 */

function sameId(left?: string | number, right?: string | number) {
  if (left == null || left === "" || right == null || right === "") return false
  return left === right || `${left}` === `${right}`
}

/**
 * 调度行是否已绑定司机
 *
 * @param row 货物行
 * @returns 是否有 driverId
 */

function hasDriver(row: DispatchCargoRow) {
  return row.driverId != null && row.driverId !== ""
}

/**
 * 同一辆车上的货物共用一名司机。
 * 后选到这辆车的货物，跟已经在车上的司机走；改司机时，这辆车上的货物一起改。
 */
export function applySharedTrip(
  rows: DispatchCargoRow[],
  rowId: string,
  patch: Partial<DispatchCargoRow>,
): DispatchCargoRow[] {
  const vehicleChanged = Object.prototype.hasOwnProperty.call(patch, "vehicleId")
  const merged = rows.map((row) => (row.id === rowId ? { ...row, ...patch } : { ...row }))
  const edited = merged.find((row) => row.id === rowId)
  if (!edited?.vehicleId) return merged

  const siblings = merged.filter((row) => row.id !== edited.id && sameId(row.vehicleId, edited.vehicleId))
  if (siblings.length === 0) return merged

  let driverId = edited.driverId
  if (vehicleChanged) {
    const lead = siblings.find(hasDriver)
    if (lead) {
      driverId = lead.driverId
    }
  }

  const lead = merged.find((row) => sameId(row.vehicleId, edited.vehicleId) && hasDriver(row)) || edited
  return merged.map((row) =>
    sameId(row.vehicleId, edited.vehicleId)
      ? {
          ...row,
          driverId,
          driverName: lead.driverName,
          driverPhone: lead.driverPhone,
          plateNo: lead.plateNo,
          vehicleType: lead.vehicleType,
          vehicleLength: lead.vehicleLength,
          vehicleName: lead.vehicleName,
        }
      : row,
  )
}

/**
 * 同一辆车里，第一行可以改司机，其余行锁定为这名司机
 *
 * @param rows 全部货物行
 * @param row 当前行
 * @returns 是否锁定为同车司机
 */
export function isSharedDriverLocked(rows: DispatchCargoRow[], row: DispatchCargoRow) {
  if (!row.vehicleId) return false
  const group = rows.filter((item) => sameId(item.vehicleId, row.vehicleId))
  return group.length > 1 && group[0]?.id !== row.id
}

/**
 * 当前行所选车辆是否被多条货物共用
 *
 * @param rows 全部货物行
 * @param row 当前行
 * @returns 是否多货同车
 */
export function isSharedVehicle(rows: DispatchCargoRow[], row: DispatchCargoRow) {
  if (!row.vehicleId) return false
  return rows.filter((item) => sameId(item.vehicleId, row.vehicleId)).length > 1
}
