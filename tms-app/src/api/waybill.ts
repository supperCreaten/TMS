import { WaybillDetail, WaybillItem } from "../interface"
import { http } from "../utils/http"

export type WaybillPageResult = {
  rows: WaybillItem[]
  total?: number
}

export type MyWaybillQuery = {
  pageNum: number
  pageSize: number
  waybillStatuses?: string[]
  waybillStatus?: string
}

/** 司机端：我的运单列表（服务端按登录 user_id 过滤，社会/公司司机通用） */
export async function queryMyWaybills(data: MyWaybillQuery | Record<string, unknown>) {
  return http.post<WaybillPageResult>("/waybill/tabulation/myPageQuery", data, {
    auth: true,
    showLoading: false,
  })
}

/** 司机端：我的运单详情 */
export async function getMyWaybillDetail(id: string | number) {
  return http.post<WaybillDetail>(`/waybill/tabulation/myQueryById/${id}`, undefined, {
    auth: true,
    showLoading: false,
  })
}

/** 司机端：确认发车（待发车 → 运输中） */
export async function departMyWaybill(id: string | number) {
  return http.post<WaybillDetail>(`/waybill/tabulation/myDepart/${id}`, undefined, {
    auth: true,
    showLoading: true,
  })
}
