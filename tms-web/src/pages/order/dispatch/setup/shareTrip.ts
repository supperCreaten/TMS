import type { DispatchCargoRow } from "../constants"

function sameId(left?: string | number, right?: string | number) {
  if (left == null || left === "" || right == null || right === "") return false
  return String(left) === String(right)
}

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
  let driverName = edited.driverName
  let driverPhone = edited.driverPhone
  if (vehicleChanged) {
    const lead = siblings.find(hasDriver)
    if (lead) {
      driverId = lead.driverId
      driverName = lead.driverName
      driverPhone = lead.driverPhone
    }
  }

  return merged.map((row) =>
    sameId(row.vehicleId, edited.vehicleId) ? { ...row, driverId, driverName, driverPhone } : row,
  )
}

/** 同一辆车里，第一行可以改司机，其余行锁定为这名司机 */
export function isSharedDriverLocked(rows: DispatchCargoRow[], row: DispatchCargoRow) {
  if (!row.vehicleId) return false
  const group = rows.filter((item) => sameId(item.vehicleId, row.vehicleId))
  return group.length > 1 && group[0]?.id !== row.id
}

export function isSharedVehicle(rows: DispatchCargoRow[], row: DispatchCargoRow) {
  if (!row.vehicleId) return false
  return rows.filter((item) => sameId(item.vehicleId, row.vehicleId)).length > 1
}
