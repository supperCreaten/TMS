import type { MenuDetail } from "@/interface"
import request from "@/utils/service"

export type { MenuDetail }

/** 菜单树或列表查询 */
export const getMenus = <T = Record<string, unknown>>(data?: Record<string, unknown>) =>
  request.post<T[]>("/api/menu/pageQuery", data ?? {})

/** 菜单详情 */
export const getMenuDetail = (params: { menuId: number | string }) =>
  request.get<MenuDetail>("/api/menu/detail", { params })

/** 新增菜单 */
export const insertMenu = (data: Record<string, unknown>) => request.post<void>("/api/menu/insert", data)

/** 修改菜单 */
export const updateMenu = (data: Record<string, unknown>) => request.post<void>("/api/menu/update", data)

/** 删除菜单 */
export const deleteMenu = (params: { menuId: number | string }) =>
  request.get<void>("/api/menu/delete", { params })
