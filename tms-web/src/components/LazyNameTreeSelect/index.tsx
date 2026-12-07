import { useCallback, useMemo, useRef } from "react"
import { TreeSelect, type TreeSelectProps } from "tdesign-react"

type TreeLoad = NonNullable<NonNullable<TreeSelectProps["treeProps"]>["load"]>
type TreeRows = Awaited<ReturnType<TreeLoad>>
type TreeNode = Record<string, unknown>

function toText(value: unknown): string {
  if (typeof value === "string") return value
  if (typeof value === "number" || typeof value === "bigint" || typeof value === "boolean") return `${value}`
  return ""
}

/**
 * 懒加载树选择：输入框回显中文名称，onNodeId 接收节点 id。
 *
 * 展开节点时请求子级，结果与进行中的请求均缓存，避免重复请求接口。
 *
 * @param props 树数据、字段键名、loadChildren 及受控 name/id
 * @returns TDesign TreeSelect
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
  const cache = useRef(new Map<string, Promise<TreeRows>>())
  const loadChildrenRef = useRef(loadChildren)
  loadChildrenRef.current = loadChildren
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange
  const onNodeIdRef = useRef(onNodeId)
  onNodeIdRef.current = onNodeId

  /** TreeSelect 字段映射：label、value、children */
  const keys = useMemo(
    () => ({ label: nameKey, value: idKey, children: "children" as const }),
    [idKey, nameKey],
  )

  /**
   * 懒加载子节点，相同 parentId 复用缓存或进行中的 Promise。
   *
   * @param node 当前展开节点
   * @returns 子节点列表 Promise
   */
  const load = useCallback<TreeLoad>(async (node) => {
    const raw = node.value
    const parentId = raw == null ? "" : typeof raw === "bigint" ? raw.toString() : raw
    const key = typeof parentId === "number" ? `${parentId}` : parentId
    const cached = cache.current.get(key)
    if (cached) return cached
    const pending = loadChildrenRef.current(parentId)
      .then((rows) => rows as TreeRows)
      .catch((error: unknown) => {
        cache.current.delete(key)
        throw error
      })
    cache.current.set(key, pending)
    return pending
  }, [])

  /** 开启懒加载并绑定 load 回调 */
  const treeProps = useMemo(
    () => ({
      lazy: true as const,
      load,
    }),
    [load],
  )

  /** 受控展示中文名称而非 id */
  const valueDisplay = useCallback(() => (value ? <span>{value}</span> : null), [value])

  /**
   * 选中变更时分别回写展示名称与节点 id。
   *
   * @param id 选中节点 id
   * @param context TDesign 节点上下文
   */
  const handleChange = useCallback((id: unknown, context: { node?: { data?: TreeNode; label?: unknown } }) => {
    const row = context?.node?.data
    const label = row?.[nameKey] != null ? toText(row[nameKey]) : context?.node?.label != null ? toText(context.node.label) : ""
    const nextId = id == null || id === "" ? "" : toText(id)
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
