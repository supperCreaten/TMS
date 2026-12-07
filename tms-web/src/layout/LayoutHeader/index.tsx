import React, { useEffect, useState } from "react"
import { useDeviceType } from "@/hooks/use-device-type"
import { usePreference, usePreferenceTheme } from "@/hooks/use-preferences"
import { useLayout } from "@/hooks/use-layout"
import { cn, useAppDispatch } from "@/utils/methods"
import { setSidebarCollapsed } from "@/store/modules/preferences"
import { headerHeight } from "../constants"
import { Button, Drawer, Space } from "tdesign-react"
import { Setting1Icon } from "tdesign-icons-react"
import PageSetting from "./components/pageSetting"
import type { LayoutHeaderProps } from "@/interface"
import UserDropdown from "./components/user-dropdown"

export type { LayoutHeaderProps } from "@/interface"

/**
 * 顶栏：承载导航插槽、页面设置与用户下拉，移动端提供侧栏开关。
 *
 * @param props 组件入参
 * @returns JSX
 */
export default function LayoutHeader({ className, children }: LayoutHeaderProps) {
  const sidebarCollapsed = usePreference("sidebarCollapsed")
  const { isMenuDark, isDark } = usePreferenceTheme()
  const { isMobile } = useDeviceType()
  const { isTopNav } = useLayout()
  const dispatch = useAppDispatch()
  const [visible, setVisible] = useState(false)
  /** Drawer 动画挂载完成后再渲染设置内容，避免 Tooltip/Popup 过早 setState */
  const [settingReady, setSettingReady] = useState(false)
  const menuText =
    isMenuDark && !isDark ? "rgba(255, 255, 255, 0.85)" : "var(--td-text-color-primary)"

  useEffect(() => {
    if (!visible) {
      setSettingReady(false)
      return
    }
    const timer = window.setTimeout(() => setSettingReady(true), 0)
    return () => window.clearTimeout(timer)
  }, [visible])

  return (
    <header
      className={cn(
        "shrink-0 flex gap-5 justify-between items-center transition-[height,padding] md:px-4",
        className,
      )}
      style={
        {
          background: isMenuDark && !isDark ? "#141414" : "var(--td-bg-color-container)",
          height: headerHeight,
          color: menuText,
          ["--app-menu-text" as string]: menuText,
        } as React.CSSProperties
      }
    >
      {isMobile && !isTopNav ? (
        <button
          type="button"
          aria-label={sidebarCollapsed ? "关闭菜单" : "打开菜单"}
          onClick={() => dispatch(setSidebarCollapsed(!sidebarCollapsed))}
          className="h-full shrink-0 px-3"
        >
          {sidebarCollapsed ? "展开" : "收起"}
        </button>
      ) : null}

      <div className="flex min-w-0 flex-1 items-center h-full overflow-hidden gap-2">{children}</div>
      <Space size="small" align="center" className="shrink-0">
        <Button variant="outline" shape="circle" icon={<Setting1Icon size={16} />} onClick={() => setVisible(true)} />
        <UserDropdown />
      </Space>
      <Drawer
        header="页面设置"
        size="medium"
        footer={<Button theme="primary">自定义底部按钮</Button>}
        visible={visible}
        destroyOnClose
        onClose={() => setVisible(false)}
      >
        {settingReady ? <PageSetting /> : null}
      </Drawer>
    </header>
  )
}
