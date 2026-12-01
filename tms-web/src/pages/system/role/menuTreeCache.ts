import api from "@/api"
import type { MenuTreeNode } from "@/interface"

let cache: MenuTreeNode[] | null = null
let pending: Promise<MenuTreeNode[]> | null = null

/** 角色授权菜单树：进程内缓存，避免每次打开弹窗全量拉取 */
export async function getRoleMenuTree(force = false): Promise<MenuTreeNode[]> {
  if (!force && cache) return cache
  if (!force && pending) return pending

  pending = api
    .getMenus()
    .then((res) => {
      cache = Array.isArray(res) ? (res as MenuTreeNode[]) : []
      return cache
    })
    .finally(() => {
      pending = null
    })

  return pending
}

export function clearRoleMenuTreeCache() {
  cache = null
  pending = null
}
