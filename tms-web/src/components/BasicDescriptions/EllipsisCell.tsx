import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react"
import { Tooltip } from "tdesign-react"
import { clsx } from "clsx"

type EllipsisCellProps = {
  children: ReactNode
  /** 省略后的 tooltip 文案；为空则不展示 tip */
  tip?: ReactNode
  maxWidth?: number | string
  className?: string
  /** 占满单元格宽度时用 block，便于 maxWidth:100% 生效 */
  block?: boolean
}

/**
 * 将 CSS 长度值规范为 style 可用字符串。
 *
 * @param value 数字按 px，字符串原样
 * @returns CSS 长度或 undefined
 */
function toCssSize(value?: number | string): string | undefined {
  if (value == null || value === "") return undefined
  return typeof value === "number" ? `${value}px` : value
}

/**
 * 判断节点是否发生单行文本溢出。
 *
 * @param el 文本容器
 * @returns 是否溢出
 */
function isTextOverflow(el: HTMLElement | null): boolean {
  if (!el) return false
  return el.scrollWidth - el.clientWidth > 1
}

/**
 * 超长文本省略；仅在实际溢出时用 Tooltip 展示完整内容。
 *
 * @param props 展示内容、最大宽度与 tip
 * @returns 省略文本节点（包 Tooltip）
 */
export default function EllipsisCell(props: EllipsisCellProps) {
  const { children, tip, maxWidth, className, block } = props
  const ref = useRef<HTMLSpanElement>(null)
  const [overflow, setOverflow] = useState(false)

  const syncOverflow = useCallback(() => {
    setOverflow(isTextOverflow(ref.current))
  }, [])

  useEffect(() => {
    const el = ref.current
    if (!el) return

    syncOverflow()
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => syncOverflow()) : null
    ro?.observe(el)
    window.addEventListener("resize", syncOverflow)
    // 弹窗打开后布局可能晚一帧才稳定
    const timer = window.setTimeout(syncOverflow, 0)

    return () => {
      ro?.disconnect()
      window.removeEventListener("resize", syncOverflow)
      window.clearTimeout(timer)
    }
  }, [children, maxWidth, tip, syncOverflow])

  const style: CSSProperties = {}
  const resolvedMaxWidth = toCssSize(maxWidth)
  if (resolvedMaxWidth) style.maxWidth = resolvedMaxWidth

  const hasTip = tip != null && tip !== false && tip !== ""
  const tipNode =
    typeof tip === "string" || typeof tip === "number" ? (
      <span className="basic-descriptions__tooltip">{tip}</span>
    ) : (
      tip
    )

  return (
    <Tooltip
      content={tipNode}
      disabled={!hasTip || !overflow}
      showArrow
      destroyOnClose
      placement="top"
      attach="body"
      delay={[0, 80]}
    >
      <span
        ref={ref}
        className={clsx("basic-descriptions__ellipsis", block && "basic-descriptions__ellipsis--block", className)}
        style={style}
        onMouseEnter={syncOverflow}
      >
        {children}
      </span>
    </Tooltip>
  )
}
