import { Children, isValidElement, type ReactNode } from "react"
import { Card } from "tdesign-react"
import type { TableSectionProps } from "@/interface"
import { clsx } from "clsx"

export type { TableSectionProps } from "@/interface"

type SlotProps = { children?: ReactNode }

/**
 * 创建仅透传 children 的具名插槽组件。
 *
 * @param displayName 用于 parse 时识别的 displayName
 * @returns 插槽组件
 */
function createSlot(displayName: string) {
  function Slot({ children }: SlotProps) {
    return <>{children}</>
  }
  Slot.displayName = displayName
  return Slot
}

const TableSectionHeader = createSlot("TableSection.Header")
const TableSectionToolbarLeft = createSlot("TableSection.ToolbarLeft")
const TableSectionToolbarRight = createSlot("TableSection.ToolbarRight")
const TableSectionContent = createSlot("TableSection.Content")
const TableSectionFooter = createSlot("TableSection.Footer")

/**
 * 读取 React 元素的 displayName。
 *
 * @param node 子节点
 * @returns displayName 或 undefined
 */
function getSlotName(node: ReactNode) {
  if (!isValidElement(node)) return undefined
  return (node.type as { displayName?: string }).displayName
}

/**
 * 读取插槽组件的 children。
 *
 * @param node 插槽元素
 * @returns children 或 null
 */
function getSlotChildren(node: ReactNode) {
  return isValidElement<SlotProps>(node) ? node.props.children : null
}

/**
 * 解析 TableSection 子树中的 Header、Footer、Toolbar 与 Content 节点。
 *
 * Toolbar 也可嵌套在 Content 内。
 *
 * @param children TableSection 的 children
 * @returns 各插槽解析结果
 */
function parseTableSectionSlots(children: ReactNode) {
  let header: ReactNode = null
  let footer: ReactNode = null
  let toolbarLeft: ReactNode = null
  let toolbarRight: ReactNode = null
  const contentNodes: ReactNode[] = []

  for (const child of Children.toArray(children)) {
    switch (getSlotName(child)) {
      case "TableSection.Header":
        header = getSlotChildren(child)
        break
      case "TableSection.Footer":
        footer = getSlotChildren(child)
        break
      case "TableSection.ToolbarLeft":
        toolbarLeft = getSlotChildren(child)
        break
      case "TableSection.ToolbarRight":
        toolbarRight = getSlotChildren(child)
        break
      case "TableSection.Content": {
        for (const node of Children.toArray(getSlotChildren(child))) {
          const name = getSlotName(node)
          if (name === "TableSection.ToolbarLeft") {
            toolbarLeft ??= getSlotChildren(node)
            continue
          }
          if (name === "TableSection.ToolbarRight") {
            toolbarRight ??= getSlotChildren(node)
            continue
          }
          contentNodes.push(node)
        }
        break
      }
      default:
        break
    }
  }

  return { header, footer, toolbarLeft, toolbarRight, content: contentNodes }
}

/**
 * 列表页标准布局：头、工具栏、主内容区与底部分区插槽，主区默认 Card 包裹。
 *
 * @param props 子插槽、是否 Card 包裹内容区及 className
 * @returns 纵向 flex 布局容器
 */
function TableSection(props: TableSectionProps) {
  const { children, isContentFullCard = true, className } = props
  const { header, footer, toolbarLeft, toolbarRight, content } = parseTableSectionSlots(children)
  const hasToolbar = Boolean(toolbarLeft || toolbarRight)

  const panelClassName = "flex min-h-0 flex-1 flex-col overflow-hidden"
  const bodyClassName = "box-border flex h-full min-h-0 flex-1 flex-col overflow-hidden"

  const body = (
    <>
      {hasToolbar ? (
        <div className="mb-3 flex min-w-0 shrink-0 items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2 overflow-hidden">{toolbarLeft}</div>
          <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">{toolbarRight}</div>
        </div>
      ) : null}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">{content}</div>
    </>
  )

  return (
    <div className={clsx("box-border flex h-full min-h-0 flex-col gap-1", className)}>
      {header ? <Card className="shrink-0">{header}</Card> : null}
      {isContentFullCard ? (
        <Card className={panelClassName} bodyClassName={bodyClassName}>
          {body}
        </Card>
      ) : (
        <div className={panelClassName}>{body}</div>
      )}
      {footer ? <Card className="shrink-0">{footer}</Card> : null}
    </div>
  )
}

type TableSectionComponent = typeof TableSection & {
  Header: typeof TableSectionHeader
  ToolbarLeft: typeof TableSectionToolbarLeft
  ToolbarRight: typeof TableSectionToolbarRight
  Content: typeof TableSectionContent
  Footer: typeof TableSectionFooter
}

const TableSectionWithSlots = TableSection as TableSectionComponent
TableSectionWithSlots.Header = TableSectionHeader
TableSectionWithSlots.ToolbarLeft = TableSectionToolbarLeft
TableSectionWithSlots.ToolbarRight = TableSectionToolbarRight
TableSectionWithSlots.Content = TableSectionContent
TableSectionWithSlots.Footer = TableSectionFooter

export default TableSectionWithSlots
