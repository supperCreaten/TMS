import type { MenuDetail } from "@/interface"
import request from "@/utils/service"

export type { MenuDetail }

/** 菜单管理 API */
export default {
  /** 菜单树或列表查询 */
  getMenus: <T = Record<string, unknown>>(data?: Record<string, unknown>) =>
    request.post<T[]>("/api/menu/pageQuery", data ?? {}),
  /** 菜单详情 */
  getMenuDetail: (params: { menuId: number | string }) =>
    request.get<MenuDetail>("/api/menu/detail", { params }),
  /** 新增菜单 */
  insertMenu: (data: Record<string, unknown>) => request.post<void>("/api/menu/insert", data),
  /** 修改菜单 */
  updateMenu: (data: Record<string, unknown>) => request.post<void>("/api/menu/update", data),
  /** 删除菜单 */
  deleteMenu: (params: { menuId: number | string }) =>
    request.get<void>("/api/menu/delete", { params }),
}
