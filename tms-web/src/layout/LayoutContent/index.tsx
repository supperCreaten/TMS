import { ELEMENT_ID_MAIN_CONTENT } from "@/layout/constants";
import { useFlatRouteList } from "@/hooks/use-flat-route-list";
import { getKeepAliveExclude, getPathnameFromCacheKey } from "@/router/utils/flat-route-list";

import { KeepAlive, useKeepAliveRef } from "keepalive-for-react";
import { Suspense, useEffect, useMemo, useRef } from "react";

import { useLocation, useOutlet } from "react-router-dom";
import { useSelector } from "react-redux";
import { setIsRefresh, setPendingRefreshPath } from "@/store/modules/tabs";
import { useAppDispatch } from "@/utils/methods";
import type { RootState } from "@/store";
import { BasicContent } from "@/components/BasicContent";

/**
 * 路由懒加载时的占位提示。
 *
 * @returns JSX
 */
function RoutePageFallback() {
  return (
    <div className="route-page-fallback flex h-full items-center justify-center text-sm text-[var(--td-text-color-secondary)]">
      页面加载中...
    </div>
  );
}

/**
 * 主内容区：Outlet + KeepAlive 缓存、标签关闭清理与刷新指令处理。
 *
 * @returns JSX
 */
export default function LayoutContent() {
  const { pathname, search } = useLocation();
  const outlet = useOutlet();
  const aliveRef = useKeepAliveRef();
  const dispatch = useAppDispatch();
  const flatRouteList = useFlatRouteList();
  const tabbarEnable = useSelector((state: RootState) => state.preferences.tabbarEnable);
  const transitionName = useSelector((state: RootState) => state.preferences.transitionName);
  const transitionEnable = useSelector((state: RootState) => state.preferences.transitionEnable);
  const transitionLoading = useSelector((state: RootState) => state.preferences.transitionLoading);
  /** 过渡过长会体感「菜单跳转卡顿」；150ms 兼顾动画与跟手 */
  const keepaliveDuration = 150;
  const destroyTimerRef = useRef<number | null>(null);
  const keepaliveCacheClass = transitionEnable ? `keepalive-${transitionName}` : undefined;
  const isRefresh = useSelector((state: RootState) => state.tab.isRefresh);
  const pendingRefreshPath = useSelector((state: RootState) => state.tab.pendingRefreshPath);
  const openTabs = useSelector((state: RootState) => state.tab.openTabs);

  /** 区分不同页面实例的 KeepAlive 缓存键（pathname + search） */
  const cacheKey = useMemo(() => {
    return pathname + search;
  }, [pathname, search]);

  /**
   * 关闭标签页时销毁对应路由缓存（标签 key 为 pathname，cacheKey 可能带 search）
   */
  useEffect(() => {
    if (!tabbarEnable) {
      return;
    }
    const openPaths = new Set(Array.from(openTabs.keys()));
    const cacheNodes = aliveRef.current?.getCacheNodes?.();
    const staleKeys =
      cacheNodes
        ?.filter((node) => !openPaths.has(getPathnameFromCacheKey(node.cacheKey)))
        .map((node) => node.cacheKey) ?? [];

    if (!staleKeys.length) {
      return;
    }

    const delay = transitionEnable ? keepaliveDuration : 0;
    const timer = window.setTimeout(() => {
      staleKeys.forEach((key) => {
        void aliveRef.current?.destroy(key);
      });
    }, delay);

    return () => clearTimeout(timer);
  }, [openTabs, tabbarEnable, aliveRef, transitionEnable, keepaliveDuration]);

  /** 关闭多 tab 时仅保留当前页缓存 */
  useEffect(() => {
    if (tabbarEnable) {
      return;
    }

    if (destroyTimerRef.current) {
      clearTimeout(destroyTimerRef.current);
    }

    const cacheNodes = aliveRef.current?.getCacheNodes?.();
    const staleKeys =
      cacheNodes?.filter((node) => node.cacheKey !== cacheKey).map((node) => node.cacheKey) ?? [];

    if (!staleKeys.length) {
      return;
    }

    const delay = transitionEnable ? keepaliveDuration : 0;
    destroyTimerRef.current = window.setTimeout(() => {
      staleKeys.forEach((key) => {
        void aliveRef.current?.destroy(key);
      });
      destroyTimerRef.current = null;
    }, delay);

    return () => {
      if (destroyTimerRef.current) {
        clearTimeout(destroyTimerRef.current);
        destroyTimerRef.current = null;
      }
    };
  }, [tabbarEnable, cacheKey, aliveRef, transitionEnable, keepaliveDuration]);

  /* 标签栏「刷新页面」：Tabbar 在 KeepAlive 外，不能用 useKeepAliveContext，只能在此用 aliveRef */
  useEffect(() => {
    if (!isRefresh) {
      return;
    }
    if (tabbarEnable) {
      aliveRef.current?.refresh(cacheKey);
    }
    dispatch(setIsRefresh(false));
  }, [isRefresh, tabbarEnable, cacheKey, dispatch, aliveRef]);

  /** 关闭当前并跳转时指定的目标页刷新：等路由落到目标 pathname 后再 refresh */
  useEffect(() => {
    if (!pendingRefreshPath || pathname !== pendingRefreshPath) {
      return;
    }
    if (tabbarEnable) {
      aliveRef.current?.refresh(cacheKey);
    }
    dispatch(setPendingRefreshPath(null));
  }, [pendingRefreshPath, pathname, tabbarEnable, cacheKey, dispatch, aliveRef]);

  /** 路由 handle.keepAlive === false 时不缓存；未开多标签时 exclude 全部以保留过渡动画 */
  const keepAliveExclude = useMemo(
    () => getKeepAliveExclude(flatRouteList, tabbarEnable),
    [flatRouteList, tabbarEnable],
  );

  return (
    <main
      id={ELEMENT_ID_MAIN_CONTENT}
      className="flex-1 overflow-hidden bg-td-bg-page text-td-text"
    >
      <div className="flex h-full min-h-0 flex-col">
        <KeepAlive
          max={8}
          transition={transitionEnable}
          duration={keepaliveDuration}
          containerClassName="keep-alive-render"
          cacheNodeClassName={keepaliveCacheClass}
          exclude={keepAliveExclude}
          activeCacheKey={cacheKey}
          aliveRef={aliveRef}
        >
          <Suspense fallback={transitionLoading ? <RoutePageFallback /> : null}>
            <BasicContent>{outlet}</BasicContent>
          </Suspense>
        </KeepAlive>
      </div>
    </main>
  );
}
