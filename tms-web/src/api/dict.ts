import type { DictDetail, DictItem, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { DictDetail, DictItem }

/** 字典分页列表 */
export const getDictPageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/dict/pageQuery", data)

/** 按字典编码查询全部字典项 */
export const getDictByCode = (data: { dictCode: string }) => request.post<DictItem[]>("/api/dict/allDict", data)

/** 新增字典 */
export const insertDict = (data: Record<string, unknown>) => request.post<void>("/api/dict/insert", data)

/** 修改字典 */
export const updateDict = (data: Record<string, unknown>) => request.post<void>("/api/dict/update", data)

/** 字典详情 */
export const getDictDetail = (id: string) => request.post<DictDetail>(`/api/dict/queryById/${id}`)

/** 删除字典（ids 为字典主键集合） */
export const deleteDict = (data: { ids: Array<number | string> }) => request.post<void>("/api/dict/delete", data)
