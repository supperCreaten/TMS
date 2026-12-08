/**
 * 判断给定的值是否为有限数字。
 *
 * @param value 待检测值
 * @returns 为 number 且非 NaN/Infinity 时为 true
 */
export function isNumber(value: unknown) {
  return typeof value === "number" && Number.isFinite(value);
}

/**
 * 判断一个值是否为字符串类型。
 *
 * @param value 待检测值
 * @returns typeof 为 string 时为 true
 */
export function isString(value: unknown) {
  return typeof value === "string";
}

/**
 * 判断对象是否为空（null / undefined / 非对象 / 无自身可枚举键）。
 *
 * @param value 待检测值
 * @returns 空对象或不可视为对象时为 true
 */
export function isEmptyObject(value: unknown): boolean {
  if (value == null || typeof value !== "object") return true;
  return Object.keys(value).length === 0;
}

/**
 * 判断是否为完整的 SVG 根元素字符串。
 *
 * @param data 待检测内容
 * @returns 匹配 <svg>...</svg> 整体时为 true
 */
export function isSvgString(data: string | unknown): boolean {
  if (typeof data !== "string") return false;
  const svgRegex = /^<svg\b[^>]*>[\s\S]*<\/svg>$/i;
  return svgRegex.test(data.trim());
}

/**
 * 根据 userAgent 判断当前是否为 Windows 环境。
 *
 * @returns 匹配 windows|win32 时为 true
 */
export function isWindowsOs() {
  const windowsRegex = /windows|win32/i;
  return windowsRegex.test(navigator.userAgent);
}
