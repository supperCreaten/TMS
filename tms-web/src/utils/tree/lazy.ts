/**
 * 将后端 hasChildren 转为 TDesign 懒加载树的 children: true，并规范化 id 为字符串。
 *
 * @param list 节点列表
 * @param options idKey、hasChildrenKey、childrenKey 字段名
 * @returns 处理后的同级节点数组
 */
export function markLazyChildren<T extends Record<string, unknown>>(
  list: T[] = [],
  options: {
    idKey: string
    hasChildrenKey?: string
    childrenKey?: string
  },
): T[] {
  const { idKey, hasChildrenKey = "hasChildren", childrenKey = "children" } = options
  return list.map((item) => {
    const id = item[idKey]
    const nested = item[childrenKey]
    const hasChildren = Boolean(item[hasChildrenKey])
    const next: Record<string, unknown> = {
      ...item,
      [idKey]: (id != null && `${id}`) || id,
    }
    if (Array.isArray(nested) && nested.length) {
      next[childrenKey] = markLazyChildren(nested as T[], options)
    } else if (hasChildren) {
      next[childrenKey] = true
    } else {
      delete next[childrenKey]
    }
    delete next[hasChildrenKey]
    return next as T
  })
}
