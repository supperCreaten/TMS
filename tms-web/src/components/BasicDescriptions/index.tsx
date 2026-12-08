import { isValidElement, type ReactNode } from "react"
import { Descriptions } from "tdesign-react"
import { clsx } from "clsx"
import type { BasicDescriptionsProps } from "@/interface"
import EllipsisCell from "./EllipsisCell"
import "./index.css"

export type { BasicDescriptionsItem, BasicDescriptionsProps } from "@/interface"

/**
 * 将节点转为可用于 Tooltip 的纯文本；复杂节点返回原节点。
 *
 * @param node 描述项 label/content
 * @param emptyText 空值占位
 * @returns 展示节点与 tip 内容
 */
function resolveDisplay(node: ReactNode, emptyText: string): { display: ReactNode; tip?: ReactNode } {
  if (node == null || node === false || node === true) {
    return { display: emptyText, tip: emptyText }
  }
  if (typeof node === "string" || typeof node === "number") {
    const text = `${node}`.trim() === "" ? emptyText : `${node}`
    return { display: text, tip: text }
  }
  // 已是自定义元素：不做文本 tip，仅做容器截断（无 tip）
  if (isValidElement(node)) {
    return { display: node }
  }
  return { display: node }
}

/**
 * 按配置包裹 label/content 的省略与 Tooltip。
 *
 * @param value 原始节点
 * @param enabled 是否启用省略
 * @param maxWidth 最大宽度
 * @param emptyText 空值占位
 * @param block 是否块级铺满
 * @returns 处理后的节点
 */
function wrapEllipsis(
  value: ReactNode,
  enabled: boolean,
  maxWidth: number | string | undefined,
  emptyText: string,
  block?: boolean,
): ReactNode {
  // TNode 可能是渲染函数，原样透传
  if (typeof value === "function") return value as ReactNode

  if (!enabled) {
    if (value == null || value === false || value === true) return emptyText
    if (typeof value === "string" && value.trim() === "") return emptyText
    return value
  }

  const { display, tip } = resolveDisplay(value, emptyText)
  return (
    <EllipsisCell tip={tip} maxWidth={maxWidth} block={block}>
      {display}
    </EllipsisCell>
  )
}

/**
 * 基于 TDesign Descriptions 的详情描述列表：label/content 超长省略，悬停展示全文。
 *
 * @param props Descriptions 透传属性及省略宽度配置
 * @returns Descriptions 实例
 */
export default function BasicDescriptions(props: BasicDescriptionsProps) {
  const {
    items,
    className,
    style,
    ellipsis = true,
    labelWidth = 120,
    labelMaxWidth,
    contentMaxWidth = "100%",
    emptyText = "-",
    colon = false,
    bordered = true,
    column = 3,
    tableLayout = "fixed",
    ...rest
  } = props

  const resolvedLabelWidth = typeof labelWidth === "number" ? `${labelWidth}px` : labelWidth
  // label 文本省略上限默认跟列宽一致
  const resolvedLabelMaxWidth = labelMaxWidth ?? labelWidth

  const mappedItems = items?.map((item) => {
    const { ellipsis: itemEllipsisProp, ...restItem } = item
    const itemEllipsis = itemEllipsisProp ?? ellipsis
    return {
      ...restItem,
      label: wrapEllipsis(item.label as ReactNode, itemEllipsis, resolvedLabelMaxWidth, emptyText),
      content: wrapEllipsis(item.content as ReactNode, itemEllipsis, contentMaxWidth, emptyText, true),
    }
  })

  return (
    <Descriptions
      {...rest}
      colon={colon}
      bordered={bordered}
      column={column}
      tableLayout={tableLayout}
      items={mappedItems}
      className={clsx("basic-descriptions", className)}
      style={{
        ["--basic-descriptions-label-width" as string]: resolvedLabelWidth,
        ...style,
      }}
    />
  )
}

type BasicDescriptionsComponent = typeof BasicDescriptions & {
  Item: typeof Descriptions.DescriptionsItem
}

;(BasicDescriptions as BasicDescriptionsComponent).Item = Descriptions.DescriptionsItem
