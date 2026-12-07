import type { FlatRouteItem, MenuItemType } from "@/interface";

export type { FlatRouteItem } from "@/interface";

/**
 * 非后端菜单的固定路由（路径需与浏览器 pathname 一致）。
 * 用于首页、个人中心等无菜单项但需 KeepAlive meta 的页面。
 */
export const STATIC_FLAT_ROUTES: Record<string, FlatRouteItem> = {
  [import.meta.env.VITE_BASE_HOME_PATH]: {
    handle: { keepAlive: true },
  },
  "/personal-center/my-profile": {
    handle: { keepAlive: true },
  },
};

/**
 * 重页面默认不进 KeepAlive（表格/树大、内存高），即使后端 isCache 为缓存。
 * 首页等轻页仍走 meta / 默认缓存。
 * 业务宽表 path 仅 logistics 侧维护。
 */
const NO_KEEP_ALIVE_PATHS = new Set([
  "/system/user",
  "/system/menu",
  "/system/dept",
  "/system/role",
  "/system/post",
  "/order",
  "/resource/driver",
  "/resource/vehicle",
  "/resource/customer",
  "/resource/carrier",
]);

/**
 * 判断指定路径是否应强制禁用 KeepAlive 缓存。
 *
 * @param path 路由 pathname
 * @returns 若在重页面黑名单中则为 true
 */
export function shouldDisableKeepAlive(path: string): boolean {
  return NO_KEEP_ALIVE_PATHS.has(path);
}

/**
 * 将菜单 meta.keepAlive（0/1 或 boolean）规范为 boolean，默认 true。
 *
 * @param value 后端或 meta 中的缓存标记
 * @returns 是否启用页面缓存
 */
export function normalizeKeepAlive(value: unknown): boolean {
  if (value === false || value === 0 || value === "0") {
    return false;
  }
  return true;
}

/** 转义正则特殊字符，用于将路径拼进 RegExp */
function escapeRegExp(str: string) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * 将路由路径转为可匹配 pathname + search 的 KeepAlive exclude 规则。
 *
 * @param path 路由 pathname，可含查询通配
 * @returns 字符串或正则 exclude 项
 */
export function pathToKeepAliveExcludePattern(path: string): string | RegExp {
  if (path.includes("?") || path.includes("*")) {
    return path;
  }
  return new RegExp(`^${escapeRegExp(path)}(\\?.*)?$`);
}

/**
 * 从菜单树扁平化路由表，key 为完整路径（与 location.pathname / 标签页 key 一致）。
 *
 * @param menus 菜单树
 * @param result 累积结果，递归时传入
 * @returns pathname → 扁平路由项 的映射
 */
export function flattenMenuRoutes(
  menus: MenuItemType[] | undefined,
  result: Record<string, FlatRouteItem> = {},
): Record<string, FlatRouteItem> {
  if (!menus?.length) {
    return result;
  }
  for (const menu of menus) {
    if (menu?.key) {
      result[menu.key] = {
        handle: {
          ...menu.meta,
          keepAlive: shouldDisableKeepAlive(menu.key)
            ? false
            : normalizeKeepAlive(menu.meta?.keepAlive),
        },
      };
    }
    if (menu.children?.length) {
      flattenMenuRoutes(menu.children, result);
    }
  }
  return result;
}

/**
 * 合并静态路由与菜单扁平路由，供 KeepAlive / 标签页等按 path 查 meta。
 *
 * @param wholeMenus store 中的完整菜单树
 * @returns 合并后的扁平路由表
 */
export function buildFlatRouteList(
  wholeMenus: MenuItemType[] | undefined,
): Record<string, FlatRouteItem> {
  return {
    ...STATIC_FLAT_ROUTES,
    ...flattenMenuRoutes(wholeMenus),
  };
}

/**
 * 根据是否开启多标签与路由 keepAlive 配置，生成 KeepAlive 的 exclude 列表。
 *
 * @param flatRouteList 扁平路由表
 * @param tabbarEnable 是否启用多标签栏
 * @returns exclude 模式数组；未开标签栏时排除全部以保留过渡动画
 */
export function getKeepAliveExclude(
  flatRouteList: Record<string, FlatRouteItem>,
  tabbarEnable: boolean,
): Array<string | RegExp> {
  if (!tabbarEnable) {
    return [/.*/];
  }
  return Object.entries(flatRouteList).reduce<Array<string | RegExp>>((acc, [path, { handle }]) => {
    if (handle.keepAlive === false) {
      acc.push(pathToKeepAliveExcludePattern(path));
    }
    return acc;
  }, []);
}

/**
 * 从 activeCacheKey（pathname + search）解析 pathname，用于与标签页 key 对齐。
 *
 * @param cacheKey KeepAlive 缓存键
 * @returns 不含 query/hash 的路径名
 */
export function getPathnameFromCacheKey(cacheKey: string): string {
  const queryIndex = cacheKey.indexOf("?");
  const hashOnlyIndex = cacheKey.indexOf("#");
  const end = queryIndex >= 0 ? queryIndex : hashOnlyIndex >= 0 ? hashOnlyIndex : cacheKey.length;
  return cacheKey.slice(0, end) || cacheKey;
}
