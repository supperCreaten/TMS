import type { ReactElement } from "react"
import { useRef } from "react"

/**
 * 自动高度容器占位组件（保留 ref 挂载点，便于后续扩展尺寸监听）。
 *
 * @param props 单个子元素与可选高度偏移
 * @returns 包裹子元素的 div
 */
export default function BasicAutoResize(props: {
  children: ReactElement
  offSet?: number
}) {
  const { children } = props
  const currentRef = useRef(null)
  return <div ref={currentRef}>{children}</div>
}
