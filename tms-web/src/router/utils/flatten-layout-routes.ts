import type { RouteObject } from "react-router-dom";

/** 去掉路径段首部的 `/` */
const stripLeadingSlash = (path: string) => path.replace(/^\//, "");

/** 将父级前缀与子 path 拼接为无首斜杠的完整段 */
const joinPath = (prefix: string, segment: string): string => {
  if (segment === "*") return "*";
  if (!prefix) return stripLeadingSlash(segment);
  return stripLeadingSlash(`${prefix}/${segment}`.replace(/\/+/g, "/"));
};

/** 递归收集嵌套路由树的叶子节点，并规范为绝对 path 或 index 路由 */
const flattenLeaves = (items: RouteObject[], prefix = ""): RouteObject[] =>
  items.flatMap((item) => {
    const fullPath = joinPath(prefix, item.path ?? "");
    if (item.children?.length) return flattenLeaves(item.children, fullPath);

    const { children: _, ...rest } = item;
    if (item.index) {
      return [prefix ? { ...rest, path: stripLeadingSlash(prefix) } : { ...rest, index: true }];
    }
    return fullPath ? [{ ...rest, path: fullPath }] : [];
  });

/**
 * 将菜单嵌套路由树展平为叶子路由（如 system/user、system/dept）。
 *
 * 供 {@link buildRoutesFromMenus} 使用：所有页面挂在根 Layout 下，
 * 避免跨顶级菜单切换时 Layout 被卸载再挂载。
 *
 * @param routes 菜单转换后的嵌套路由树
 * @returns 展平后的叶子路由列表
 */
export function flattenLayoutRouteChildren(routes: RouteObject[]): RouteObject[] {
  return routes.flatMap((route) => {
    const items = route.children?.length ? route.children : [route];
    const prefix = route.children?.length ? stripLeadingSlash(route.path ?? "") : "";
    return flattenLeaves(items, prefix);
  });
}
