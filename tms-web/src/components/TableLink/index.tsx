import type { MouseEvent, ReactNode } from "react"
import { cn } from "@/utils/methods"

type TableLinkProps = {
  children: ReactNode
  onClick?: () => void
  className?: string
  title?: string
}

/** 表格内编号跳转：主题色文字，不用 Button */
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
