import type { RoleDetail, RoleMenuConfig, RoleUserConfig, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

/** 角色分页列表 */
export const getRoleList = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/role/pageQuery", data)

/** 新增角色 */
export const insertRole = (data: Record<string, unknown>) => request.post<void>("/api/role/insert", data)

/** 修改角色 */
export const updateRole = (data: Record<string, unknown>) => request.post<void>("/api/role/update", data)

/** 修改角色状态 */
export const updateRoleStatus = (data: Record<string, unknown>) =>
  request.post<void>("/api/role/updateStatus", data)

/** 角色详情 */
export const getRoleDetail = (params: { roleId: number | string }) =>
  request.get<RoleDetail>("/api/role/detail", { params })

/** 角色授权菜单树 */
export const getRoleMenuTree = (params?: { roleId?: number | string }) =>
  request.get<import("@/interface").MenuTreeNode[]>("/api/role/menuTree", { params })

/** 查询角色已授权菜单 */
export const getMenuConfig = (params: { roleId: number | string }) =>
  request.get<RoleMenuConfig>("/api/role/roleToMenu", { params })

/** 保存角色菜单授权 */
export const saveMenuToRole = (data: Record<string, unknown>) =>
  request.post<void>("/api/role/saveMenuToRole", data)

/** 保存角色用户授权 */
export const setUserConfig = (data: Record<string, unknown>) =>
  request.post<void>("/api/role/saveUserToRole", data)

/** 查询角色已授权用户 */
export const getUserConfig = (params: { roleId: number | string }) =>
  request.get<RoleUserConfig>("/api/role/roleToUser", { params })

/** 取消角色用户授权 */
export const cancelUserToRole = (data: Record<string, unknown>) =>
  request.post<void>("/api/role/cancelUserToRole", data)

/** 删除角色 */
export const deleteRole = (params: { roleId: number | string }) =>
  request.get<void>("/api/role/delete", { params })
