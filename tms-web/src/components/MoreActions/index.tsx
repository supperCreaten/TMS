import { memo, useMemo } from "react"
import { Button, Dropdown, type ButtonProps, type DropdownProps } from "tdesign-react"
import { ChevronDownIcon } from "tdesign-icons-react"
import type { MoreActionItem, MoreActionsProps } from "@/interface"
import { clsx } from "clsx"

export type { MoreActionItem, MoreActionsProps } from "@/interface"

/**
 * 将行内操作项主题映射为 Dropdown 选项主题。
 *
 * @param theme 操作项主题
 * @returns Dropdown 可用的 theme
 */
function mapDropdownTheme(
  theme?: MoreActionItem["theme"],
): "default" | "success" | "warning" | "error" | undefined {
  if (!theme || theme === "default") return "default"
  if (theme === "danger") return "error"
  return theme
}

/**
 * 将操作项主题映射为行内 Button 的 theme。
 *
 * @param theme 操作项主题
 * @returns Button theme
 */
function toButtonTheme(theme?: MoreActionItem["theme"]): ButtonProps["theme"] {
  if (theme === "danger" || theme === "error") return "danger"
  if (theme === "warning") return "warning"
  if (theme === "success") return "success"
  return "primary"
}

/**
 * 表格行操作区：前 N 项平铺展示，其余收入「更多」下拉。
 *
 * @param props 操作项列表、可见数量与按钮样式透传
 * @returns 行内按钮组或 null（无可见项时）
 */
function MoreActions(props: MoreActionsProps) {
  const {
    items,
    maxVisible = 1,
    moreText = "更多",
    moreButtonProps,
    actionButtonProps,
    className,
    dropdownProps,
  } = props

  /** 过滤 visible 为 false 的操作项 */
  const visibleItems = useMemo(
    () => items.filter((item) => item.visible !== false),
    [items],
  )

  /** 按 maxVisible 拆分为行内展示与「更多」菜单项 */
  const { inlineItems, moreItems } = useMemo(() => {
    const limit = Number.isFinite(maxVisible) ? Math.max(0, maxVisible) : visibleItems.length
    if (limit >= visibleItems.length) {
      return { inlineItems: visibleItems, moreItems: [] as MoreActionItem[] }
    }
    return {
      inlineItems: visibleItems.slice(0, limit),
      moreItems: visibleItems.slice(limit),
    }
  }, [maxVisible, visibleItems])

  /** 将「更多」中的项转为 Dropdown options */
  const options = useMemo<NonNullable<DropdownProps["options"]>>(
    () =>
      moreItems.map((item) => ({
        content: item.label,
        value: item.key,
        disabled: item.disabled,
        divider: item.divider,
        theme: mapDropdownTheme(item.theme),
        ...(item.prefixIcon ? { prefixIcon: item.prefixIcon as never } : {}),
      })),
    [moreItems],
  )

  /** 点击下拉项时触发对应操作的 onClick */
  const handleDropdownClick: DropdownProps["onClick"] = (dropdownItem) => {
    const target = moreItems.find((item) => item.key === dropdownItem.value)
    target?.onClick?.()
  }

  if (!visibleItems.length) return null

  return (
    <div className={clsx("inline-flex flex-nowrap items-center justify-center gap-1 whitespace-nowrap", className)}>
      {inlineItems.map((item) => (
        <Button
          key={item.key}
          theme={toButtonTheme(item.theme)}
          variant="text"
          disabled={item.disabled}
          {...actionButtonProps}
          onClick={() => item.onClick?.()}
        >
          {item.label}
        </Button>
      ))}

      {moreItems.length > 0 && (
        <Dropdown
          trigger="click"
          placement="bottom-left"
          minColumnWidth={96}
          {...dropdownProps}
          options={options}
          onClick={handleDropdownClick}
        >
          <Button theme="primary" variant="text" {...moreButtonProps}>
            <span className="inline-flex items-center gap-0.5">
              {moreText}
              <ChevronDownIcon size={14} />
            </span>
          </Button>
        </Dropdown>
      )}
    </div>
  )
}

export default memo(MoreActions)
