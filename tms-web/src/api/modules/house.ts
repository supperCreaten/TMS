import type { HouseDetail, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { HouseDetail }

/** 仓库管理 API */
export default {
  /** 仓库分页列表 */
  getHousePageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/house/pageQuery", data),
  /** 新增仓库 */
  insertHouse: (data: Record<string, unknown>) => request.post<void>("/api/house/insert", data),
  /** 修改仓库 */
  updateHouse: (data: Record<string, unknown>) => request.post<void>("/api/house/update", data),
  /** 仓库详情 */
  getHouseDetail: (id: string) => request.post<HouseDetail>(`/api/house/queryById/${id}`),
  /** 删除仓库 */
  deleteHouse: (data: string[]) => request.post<void>("/api/house/delete", data),
}
