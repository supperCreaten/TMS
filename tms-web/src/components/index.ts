import type { ReactNode } from "react";
import { Children, isValidElement } from "react"
type SlotProps = { children?: ReactNode }

/**
 * 在复合组件子节点中按 displayName 查找具名插槽内容。
 *
 * @param children 复合组件的 children
 * @param slotName 插槽组件的 displayName
 * @returns 匹配插槽的 children，未找到时返回 null
 */
export function findSlot(children: ReactNode, slotName: string): ReactNode {
  const slot = Children.toArray(children).find((child) => {
    if (!isValidElement<SlotProps>(child)) return false
    const type = child.type as { displayName?: string }
    return type?.displayName === slotName
  })

  return isValidElement<SlotProps>(slot) ? slot.props.children : null
}
