import type { ReactElement, ReactNode } from "react";
import { isValidElement } from "react";

/**
 * 从路由 handle.title 提取可存储的字符串标题。
 *
 * @param routeTitle 路由 meta 标题节点
 * @returns 用于标签展示的纯文本
 */
export function extractRouteLabel(routeTitle: ReactNode | undefined): string {
  if (routeTitle == null || routeTitle === false || routeTitle === true) return "";
  if (isValidElement(routeTitle)) {
    const children = (routeTitle as ReactElement<{ children?: ReactNode }>).props?.children;
    if (children == null || children === false || children === true || isValidElement(children)) return "";
    return `${children}`;
  }
  return `${routeTitle}`;
}

/**
 * 拼接标签对应完整路径（pathname + search + hash）。
 *
 * @param pathname 标签 pathname
 * @param historyState 打开标签时记录的 search/hash
 * @returns 供 navigate 使用的完整 location 路径
 */
export function buildTabLocationPath(
  pathname: string,
  historyState?: { search?: string; hash?: string },
): string {
  const search = historyState?.search ?? "";
  const hash = historyState?.hash ?? "";
  return pathname + search + hash;
}
