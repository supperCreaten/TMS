import { VehicleItem } from "../interface"
import { http } from "../utils/http"

export type VehiclePageResult = {
  rows: VehicleItem[]
  total?: number
}

/** 当前司机绑定的车辆列表 */
export async function queryMyVehicles(
  data?: { pageNum?: number; pageSize?: number },
  options?: { showLoading?: boolean },
) {
  return http.post<VehiclePageResult>("/vehicle/myList", data ?? { pageNum: 1, pageSize: 50 }, {
    auth: true,
    showLoading: options?.showLoading ?? false,
  })
}
