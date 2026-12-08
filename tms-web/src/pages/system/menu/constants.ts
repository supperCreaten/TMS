import { MENU_TYPE } from "@/constants/menu"

/**
 * 菜单类型下拉选项（目录、菜单、按钮、页面）。
 */
export const MENU_TYPE_OPTIONS = [
  { label: "目录", value: MENU_TYPE.DIRECTORY },
  { label: "菜单", value: MENU_TYPE.MENU },
  { label: "按钮", value: MENU_TYPE.BUTTON },
  { label: "页面", value: MENU_TYPE.PAGE },
]

/**
 * 菜单类型 code 到表格/表单展示文案的映射。
 */
export const MENU_TYPE_LABEL: Record<string, string> = {
  [MENU_TYPE.DIRECTORY]: "目录",
  [MENU_TYPE.MENU]: "菜单",
  [MENU_TYPE.BUTTON]: "按钮",
  [MENU_TYPE.PAGE]: "页面",
}

/**
 * 是否外链选项：0=是，1=否。
 */
export const FRAME_OPTIONS = [
  { label: "是", value: "0" },
  { label: "否", value: "1" },
]

/**
 * 菜单显示状态：0=显示，1=隐藏。
 */
export const VISIBLE_OPTIONS = [
  { label: "显示", value: "0" },
  { label: "隐藏", value: "1" },
]

/**
 * 菜单启用状态：0=正常，1=停用。
 */
export const STATUS_OPTIONS = [
  { label: "正常", value: "0" },
  { label: "停用", value: "1" },
]

/**
 * 表单 keepAlive：1=缓存，0=不缓存（与后端 isCache 0/1 语义相反）。
 */
export const KEEP_ALIVE_OPTIONS = [
  { label: "缓存", value: "1" },
  { label: "不缓存", value: "0" },
]

/**
 * 目录或菜单类型是否展示图标字段。
 *
 * @param menuType 菜单类型 code
 * @returns 目录/菜单为 true
 */
export function shouldShowIcon(menuType?: string) {
  return menuType === MENU_TYPE.DIRECTORY || menuType === MENU_TYPE.MENU
}

/**
 * 菜单或页面类型是否展示路由等明细字段。
 *
 * @param menuType 菜单类型 code
 * @returns 菜单/页面为 true
 */
export function shouldShowMenuDetailFields(menuType?: string) {
  return menuType === MENU_TYPE.MENU || menuType === MENU_TYPE.PAGE
}

/**
 * 仅菜单类型是否展示外链相关字段。
 *
 * @param menuType 菜单类型 code
 * @returns 菜单类型为 true
 */
export function shouldShowFrameFields(menuType?: string) {
  return menuType === MENU_TYPE.MENU
}

/**
 * 表单 keepAlive 转为后端 isCache（1 缓存 → "0"）。
 *
 * @param keepAlive 表单缓存选项值
 * @returns 后端 isCache 字符串
 */
export function keepAliveToIsCache(keepAlive?: string) {
  return (keepAlive === "1" && "0") || "1"
}

/**
 * 后端 isCache 转为表单 keepAlive（"0" 缓存 → "1"）。
 *
 * @param isCache 接口返回的 isCache
 * @returns 表单 keepAlive 选项值
 */
export function isCacheToKeepAlive(isCache?: string | number) {
  return ((isCache == null || isCache === "0" || isCache === 0) && "1") || "0"
}