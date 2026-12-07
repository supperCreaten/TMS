import { useEffect, useState, type ComponentProps, type ReactNode } from "react"
import { Tooltip } from "tdesign-react"

type TooltipProps = ComponentProps<typeof Tooltip>

/**
 * 延迟一帧再挂载 Tooltip，避免 Drawer/过渡动画期间 Popup 在未 mount 完成时 setState。
 *
 * 用于规避 React 19 相关告警。
 *
 * @param props TDesign Tooltip 属性及 children、fallback
 * @returns 就绪前的占位或 Tooltip 包裹的 children
 */
export function DelayedTooltip({
  children,
  fallback,
  ...tooltipProps
}: TooltipProps & {
  children: ReactNode
  /** 未就绪时的占位（默认直接渲染 children） */
  fallback?: ReactNode
}) {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (!cancelled) setReady(true)
    }, 0)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [])

  if (!ready) return <>{fallback ?? children}</>

  return (
    <Tooltip destroyOnClose {...tooltipProps}>
      {children}
    </Tooltip>
  )
}
