import { useRef } from "react"
import { TreeSelect, type TreeSelectProps } from "tdesign-react"

type TreeNode = Record<string, unknown>

/**
 * 树选择：输入框回显中文名称，onNodeId 拿到节点 id。
 * lazy 为 true，只在展开节点时请求子级，同一节点不重复请求。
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
  const cache = useRef(new Map<string, unknown[]>())

  return (
    <TreeSelect
      clearable
      filterable
      disabled={disabled}
      placeholder={placeholder}
      data={data}
      keys={{ label: nameKey, value: idKey, children: "children" }}
      value={nodeId || undefined}
      valueDisplay={() => (value ? <span>{value}</span> : null)}
      treeProps={{
        lazy: true,
        load: async (node) => {
          const parentId = node.value as string | number
          const key = String(parentId)
          const cached = cache.current.get(key)
          if (cached) return cached as never
          const list = await loadChildren(parentId)
          cache.current.set(key, list)
          return list as never
        },
      }}
      onPopupVisibleChange={onPopupVisibleChange}
      onChange={(id, context) => {
        const row = context?.node?.data as TreeNode | undefined
        const label = row?.[nameKey] != null ? String(row[nameKey]) : context?.node?.label != null ? String(context.node.label) : ""
        const nextId = id == null || id === "" ? "" : String(id)
        onChange?.(nextId ? label : "")
        onNodeId?.(nextId)
      }}
      popupProps={{ overlayInnerStyle: { maxHeight: 360 } }}
    />
  )
}
