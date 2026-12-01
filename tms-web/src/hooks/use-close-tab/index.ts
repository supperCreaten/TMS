import { useCallback } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useAppDispatch } from "@/utils/methods"
import { closeTabSilent, setPendingRefreshPath } from "@/store/modules/tabs"

const homePath = import.meta.env.VITE_BASE_HOME_PATH

export interface CloseTabOptions {
  /** 跳转目标路由地址 */
  path: string
  /** 是否刷新目标页，默认 false */
  refresh?: boolean
}

/** 从路由地址中取出 pathname（去掉 query / hash） */
function getPathname(to: string) {
  return to.split("?")[0]?.split("#")[0] || to
}

/**
 * 关闭当前标签页并跳转到其他页面
 *
 * @example
 * const closeTab = useCloseTab()
 * closeTab({ path: "/order", refresh: true })
 */
export function useCloseTab() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const dispatch = useAppDispatch()

  return useCallback(
    (options: CloseTabOptions) => {
      const { path, refresh = false } = options ?? {}
      if (!path) return

      const currentPath = pathname
      const targetPathname = getPathname(path)

      if (refresh) {
        dispatch(setPendingRefreshPath(targetPathname))
      }

      navigate(path)

      // 静默关闭当前页，避免 removeTab 改写 activeKey 与 navigate 竞态
      if (currentPath && currentPath !== homePath && currentPath !== targetPathname) {
        dispatch(closeTabSilent(currentPath))
      }
    },
    [navigate, pathname, dispatch],
  )
}
