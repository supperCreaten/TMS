import { useCallback, useMemo, useRef } from "react"
import { TreeSelect, type TreeSelectProps } from "tdesign-react"

type TreeNode = Record<string, unknown>

/**
 * 树选择：输入框回显中文名称，onNodeId 拿到节点 id。
 * lazy 为 true，只在展开节点时请求子级；结果与进行中的请求都会缓存，避免重复打接口。
 */
export default function LazyNameTreeSelect(props: {
  value?: string
  onChange?: (name: string) => void
  nodeId?: string
  onNodeId?: (id: string) => void
  data: TreeSelectProps["data"]
  idKey: string
  nameKey: string
  loadChildren: (parentId: string | number) => Promise<unknown[]>
  disabled?: boolean
  placeholder?: string
  onPopupVisibleChange?: (visible: boolean) => void
}) {
  const { value, onChange, nodeId, onNodeId, data, idKey, nameKey, loadChildren, disabled, placeholder, onPopupVisibleChange } = props
  const cache = useRef(new Map<string, Promise<unknown[]>>())
  const loadChildrenRef = useRef(loadChildren)
  loadChildrenRef.current = loadChildren
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const onNodeIdRef = useRef(onNodeId)
  onNodeIdRef.current = onNodeId

  const keys = useMemo(
    () => ({ label: nameKey, value: idKey, children: "children" as const }),
    [idKey, nameKey],
  )

  const load = useCallback(async (node: { value?: string | number }) => {
    const parentId = node.value as string | number
    const key = String(parentId)
    const cached = cache.current.get(key)
    if (cached) return cached
    const pending = loadChildrenRef.current(parentId).catch((error) => {
      cache.current.delete(key)
      throw error
    })
    cache.current.set(key, pending)
    return pending
  }, [])

  const treeProps = useMemo(
    () => ({
      lazy: true as const,
      load,
    }),
    [load],
  )

  const valueDisplay = useCallback(() => (value ? <span>{value}</span> : null), [value])

  const handleChange = useCallback((id: unknown, context: { node?: { data?: TreeNode; label?: unknown } }) => {
    const row = context?.node?.data
    const label =
      row?.[nameKey] != null
        ? String(row[nameKey])
        : context?.node?.label != null
          ? String(context.node.label)
          : ""
    const nextId = id == null || id === "" ? "" : String(id)
    onChangeRef.current?.(nextId ? label : "")
    onNodeIdRef.current?.(nextId)
  }, [nameKey])

  return (
    <TreeSelect
      clearable
      filterable
      disabled={disabled}
      placeholder={placeholder}
      data={data}
      keys={keys}
      value={nodeId || undefined}
      valueDisplay={valueDisplay}
      treeProps={treeProps}
      onPopupVisibleChange={onPopupVisibleChange}
      onChange={handleChange}
      popupProps={{ overlayInnerStyle: { maxHeight: 360 } }}
    />
  )
}
