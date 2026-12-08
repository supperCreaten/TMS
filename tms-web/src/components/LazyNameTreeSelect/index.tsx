import { useCallback, useEffect, useMemo, useRef } from "react"
import { TreeSelect, type TreeSelectProps } from "tdesign-react"

type TreeLoad = NonNullable<NonNullable<TreeSelectProps["treeProps"]>["load"]>
type TreeRows = Awaited<ReturnType<TreeLoad>>
type TreeNode = Record<string, unknown>

function readText(value: unknown) {
  return (value != null && value !== "" && `${value}`) || ""
}

/**
 * 懒加载树选择：选中值与回显都是中文名称，再按名称找到节点 id。
 *
 * 展开节点时请求子级，结果与进行中的请求均缓存，避免重复请求接口。
 *
 * @param props 树数据、字段键名、loadChildren 及受控名称
 * @returns TDesign TreeSelect
 */
export default function LazyNameTreeSelect(props: {
  value?: string | number
  onChange?: (name: string) => void
  onNodeId?: (id: string) => void
  data: TreeSelectProps["data"]
  idKey: string
  nameKey: string
  loadChildren: (parentId: string | number) => Promise<unknown[]>
  disabled?: boolean
  placeholder?: string
  onPopupVisibleChange?: (visible: boolean) => void
}) {
  const { value, onChange, onNodeId, data, idKey, nameKey, loadChildren, disabled, placeholder, onPopupVisibleChange } = props
  const cache = useRef(new Map<string, Promise<TreeRows>>())
  const nameToId = useRef(new Map<string, string>())
  const loadChildrenRef = useRef(loadChildren)
  loadChildrenRef.current = loadChildren
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const onNodeIdRef = useRef(onNodeId)
  onNodeIdRef.current = onNodeId
  const idKeyRef = useRef(idKey)
  idKeyRef.current = idKey
  const nameKeyRef = useRef(nameKey)
  nameKeyRef.current = nameKey
  const valueRef = useRef(value)
  valueRef.current = value
  const lastIdRef = useRef<string | undefined>(undefined)

  const indexRows = useCallback((rows: unknown) => {
    if (!Array.isArray(rows)) return
    const currentNameKey = nameKeyRef.current
    const currentIdKey = idKeyRef.current
    for (const row of rows) {
      if (row == null || typeof row !== "object") continue
      const record = row as TreeNode
      const name = readText(record[currentNameKey])
      const id = readText(record[currentIdKey])
      name && id && nameToId.current.set(name, id)
      Array.isArray(record.children) && indexRows(record.children)
    }
  }, [])

  const emitId = useCallback((id: string) => {
    if (lastIdRef.current === id) return
    lastIdRef.current = id
    onNodeIdRef.current?.(id)
  }, [])

  const syncIdByName = useCallback(
    (name?: string | number) => {
      const text = readText(name)
      if (!text) return
      const id = nameToId.current.get(text)
      id && emitId(id)
    },
    [emitId],
  )

  useEffect(() => {
    indexRows(data)
    syncIdByName(value)
  }, [data, value, indexRows, syncIdByName])

  /** 选中值用中文名称，便于未展开时也能回显 */
  const keys = useMemo(
    () => ({ label: nameKey, value: nameKey, children: "children" as const }),
    [nameKey],
  )

  /**
   * 按节点 id 懒加载子级，相同 parentId 复用缓存或进行中的 Promise。
   *
   * @param node 当前展开节点
   * @returns 子节点列表 Promise
   */
  const load = useCallback<TreeLoad>(
    async (node) => {
      const row = (node as { data?: TreeNode }).data
      const parentId = readText(row?.[idKeyRef.current]) || nameToId.current.get(readText(node.value)) || ""
      const cached = cache.current.get(parentId)
      if (cached) return cached
      const pending = loadChildrenRef
        .current(parentId)
        .then((rows) => {
          indexRows(rows)
          syncIdByName(valueRef.current)
          return rows as TreeRows
        })
        .catch((error: unknown) => {
          cache.current.delete(parentId)
          throw error
        })
      cache.current.set(parentId, pending)
      return pending
    },
    [indexRows, syncIdByName],
  )

  const treeProps = useMemo(
    () => ({
      lazy: true as const,
      load,
    }),
    [load],
  )

  /**
   * 选中中文名称后，从节点或名称索引取出 id。
   *
   * @param name 选中的中文名称
   * @param context TDesign 节点上下文
   */
  const handleChange = useCallback(
    (name: unknown, context: { node?: { data?: TreeNode } }) => {
      const text = readText(name)
      const rowId = readText(context?.node?.data?.[idKeyRef.current])
      const id = rowId || (text && nameToId.current.get(text)) || ""
      text && id && nameToId.current.set(text, id)
      onChangeRef.current?.(text)
      emitId((text && id) || "")
    },
    [emitId],
  )

  return (
    <TreeSelect
      clearable
      filterable
      disabled={disabled}
      placeholder={placeholder}
      data={data}
      keys={keys}
      value={readText(value) || undefined}
      treeProps={treeProps}
      onPopupVisibleChange={onPopupVisibleChange}
      onChange={handleChange}
      popupProps={{ overlayInnerStyle: { maxHeight: 360 } }}
    />
  )
}
