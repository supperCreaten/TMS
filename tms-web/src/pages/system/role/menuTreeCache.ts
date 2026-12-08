import { getRoleMenuTree as fetchRoleMenuTree } from "@/api/role"
import type { MenuTreeNode } from "@/interface"

const cacheByKey = new Map<string, MenuTreeNode[]>()
const pendingByKey = new Map<string, Promise<MenuTreeNode[]>>()

/**
 * 生成角色菜单树缓存键。
 *
 * @param roleId 角色 ID，新建角色时为空
 * @returns 缓存 Map 使用的字符串键
 */
function cacheKey(roleId?: number | string) {
  return (roleId != null && roleId !== "" && `${roleId}`) || "new"
}

/**
 * 获取角色授权菜单树（按角色 ID 去重缓存，支持并发合并）。
 *
 * @param force 为 true 时跳过缓存强制请求
 * @param roleId 角色 ID，新建角色可不传
 * @returns 菜单树节点数组
 */
export async function getRoleMenuTree(force = false, roleId?: number | string): Promise<MenuTreeNode[]> {
  const key = cacheKey(roleId)
  if (!force && cacheByKey.has(key)) return cacheByKey.get(key) as MenuTreeNode[]
  if (!force && pendingByKey.has(key)) return pendingByKey.get(key) as Promise<MenuTreeNode[]>

  const pending = fetchRoleMenuTree((roleId != null && roleId !== "" && { roleId }) || undefined)
    .then((res) => {
      const tree = Array.isArray(res) ? (res as MenuTreeNode[]) : []
      cacheByKey.set(key, tree)
      return tree
    })
    .finally(() => {
      pendingByKey.delete(key)
    })
  pendingByKey.set(key, pending)
  return pending
}

/**
 * 清空角色菜单树内存缓存（新增/编辑角色后刷新树用）。
 */
export function clearRoleMenuTreeCache() {
  cacheByKey.clear()
  pendingByKey.clear()
}