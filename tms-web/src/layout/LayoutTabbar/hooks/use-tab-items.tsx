import { useMemo, type ReactNode } from "react";
import type { TabStateType } from "@/store/modules/tabs";

export type TabRenderItem = TabStateType & {
  icon?: ReactNode;
  display: ReactNode;
};

/**
 * 将 openTabs 转为标签栏渲染数据。
 *
 * @param openTabs 已打开标签 Map
 * @returns 带展示标题与图标的标签项数组
 */
export function useTabItems(openTabs: Map<string, TabStateType>) {
  return useMemo(
    () =>
      Array.from(openTabs.values()).map((item) => {
        const withIcon = item as TabStateType & { icon?: ReactNode };
        return {
          ...item,
          icon: withIcon.icon,
          label: item.label,
          display: item.newTabTitle ?? item.label,
        } as TabRenderItem;
      }),
    [openTabs],
  );
}
