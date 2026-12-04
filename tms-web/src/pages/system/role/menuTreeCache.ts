import api from "@/api"
import type { MenuTreeNode } from "@/interface"

const cacheByKey = new Map<string, MenuTreeNode[]>()
const pendingByKey = new Map<string, Promise<MenuTreeNode[]>>()

function cacheKey(roleId?: number | string) {
  return roleId == null || roleId === "" ? "new" : String(roleId)
}

/** 角色授权菜单树（按角色范围缓存） */
export async function getRoleMenuTree(force = false, roleId?: number | string): Promise<MenuTreeNode[]> {
  const key = cacheKey(roleId)
  if (!force && cacheByKey.has(key)) return cacheByKey.get(key) as MenuTreeNode[]
  if (!force && pendingByKey.has(key)) return pendingByKey.get(key) as Promise<MenuTreeNode[]>

  const pending = api
    .getRoleMenuTree(roleId == null || roleId === "" ? undefined : { roleId })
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

export function clearRoleMenuTreeCache() {
  cacheByKey.clear()
  pendingByKey.clear()
}
