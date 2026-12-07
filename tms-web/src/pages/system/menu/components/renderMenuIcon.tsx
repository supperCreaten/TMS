import CreateComponent from "@/components/CreateComponent"
import { createIconifyIcon } from "@/icons"

/**
 * 按菜单配置的 icon 字符串渲染 Iconify 图标组件。
 *
 * @param icon 图标名称（不含 svg: 前缀）
 * @returns 图标 React 节点；无 icon 时返回 null
 */
export function renderMenuIcon(icon?: string) {
  if (!icon) return null
  return CreateComponent(createIconifyIcon(`svg:${icon}`), { width: "1.25em", height: "1.25em" })
}
