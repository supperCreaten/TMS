import type { MouseEvent, ReactNode } from "react"
import { cn } from "@/utils/methods"

type TableLinkProps = {
  children: ReactNode
  onClick?: () => void
  className?: string
  title?: string
}

/**
 * 表格内链接样式操作（如编号跳转）：主题色文字链，不使用 Button。
 *
 * @param props 展示文案与点击回调
 * @returns 阻止默认导航的锚点元素
 */
export default function TableLink(props: TableLinkProps) {
  const { children, onClick, className, title } = props
  return (
    <a
      title={title}
      className={cn(
        "cursor-pointer text-(--td-brand-color) hover:text-(--td-brand-color-hover) hover:underline",
        className,
      )}
      onClick={(e: MouseEvent) => {
        e.preventDefault()
        onClick?.()
      }}
    >
      {children}
    </a>
  )
}
