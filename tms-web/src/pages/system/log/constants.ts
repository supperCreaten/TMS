/**
 * 登录结果：0 成功，1 失败。
 */
export const LOGIN_STATUS_OPTIONS = [
  { label: "成功", value: "0" },
  { label: "失败", value: "1" },
]

/**
 * 操作结果：0 成功，1 失败。
 */
export const OPER_STATUS_OPTIONS = [
  { label: "成功", value: 0 },
  { label: "失败", value: 1 },
]

/**
 * 操作业务类型，与后端 BusinessType 序号一致。
 */
export const BUSINESS_TYPE_OPTIONS = [
  { label: "其它", value: 0 },
  { label: "新增", value: 1 },
  { label: "修改", value: 2 },
  { label: "删除", value: 3 },
  { label: "授权", value: 4 },
  { label: "导出", value: 5 },
  { label: "导入", value: 6 },
  { label: "强退", value: 7 },
  { label: "生成代码", value: 8 },
  { label: "清空", value: 9 },
]

/**
 * 登录客户端。
 */
export const CLIENT_TYPE_OPTIONS = [
  { label: "管理端", value: "web" },
  { label: "移动端", value: "app" },
]

const BUSINESS_TYPE_LABEL: Record<string, string> = Object.fromEntries(
  BUSINESS_TYPE_OPTIONS.map((item) => [`${item.value}`, item.label]),
)

/**
 * 业务类型序号转中文。
 *
 * @param value 后端 businessType
 * @returns 中文名称，未知时回退原值
 */
export function businessTypeLabel(value?: string | number) {
  if (value == null || value === "") return "-"
  return BUSINESS_TYPE_LABEL[`${value}`] ?? `${value}`
}

/**
 * 客户端类型转中文。
 *
 * @param value web 或 app
 * @returns 展示文案
 */
export function clientTypeLabel(value?: string) {
  if (!value) return "-"
  return CLIENT_TYPE_OPTIONS.find((item) => item.value === value)?.label ?? value
}

/**
 * 把日期范围写入查询参数。只在起止都有值时提交，避免空数组打到接口。
 *
 * @param params 已过滤的查询对象
 * @param range 日期范围
 * @param startKey 开始时间字段
 * @param endKey 结束时间字段
 */
export function applyTimeRange(
  params: Record<string, unknown>,
  range: unknown,
  startKey: string,
  endKey: string,
) {
  if (!Array.isArray(range) || range.length < 2 || !range[0] || !range[1]) return
  params[startKey] = range[0]
  params[endKey] = range[1]
}

/** 从 User-Agent 拆出的终端信息，详情里单独成行 */
export interface UaParts {
  version: string
  engine: string
  arch: string
  platform: string
}

/**
 * 把 User-Agent 拆成版本、内核、位数和系统版本。匹配不到时返回 "-"。
 *
 * @param ua 原始 User-Agent
 * @returns 可直接放进详情表的四段文本
 */
export function parseUserAgent(ua?: string | null): UaParts {
  const empty: UaParts = { version: "-", engine: "-", arch: "-", platform: "-" }
  if (!ua) return empty
  const inside = ua.match(/\(([^)]+)\)/)?.[1]
  const platformText = inside?.split(";")[0]?.trim()
  const platform = platformText ? platformText : "-"
  const arch = /Win64|WOW64|x64|x86_64|arm64|aarch64/i.test(ua)
    ? "64 位"
    : /Android|iPhone|iPad/i.test(ua)
      ? "移动设备"
      : "-"
  const engine = ua.match(/(AppleWebKit|Gecko)\/[\d.]+/)?.[0] ?? "-"
  const versionMatch = ua.match(/(Edg|Chrome|Firefox|Version)\/[\d.]+/)
  const version = versionMatch ? versionMatch[0].replace(/^Version\//, "Safari ") : "-"
  return { version, engine, arch, platform }
}

/** 详情里长文本超过该长度就截断，避免一次排版过大的 JSON */
const LOG_TEXT_LIMIT = 8000

/**
 * 详情长文本格式化。短 JSON 会缩进，超长内容截断，列表页不调用。
 *
 * @param value 原始文本
 * @returns 用于详情展示的字符串
 */
export function formatLogText(value?: string | number | null) {
  if (value == null || value === "") return "-"
  const text = `${value}`
  if (text.length > LOG_TEXT_LIMIT) {
    return `${text.slice(0, LOG_TEXT_LIMIT)}\n…（内容过长，已截断展示）`
  }
  const trimmed = text.trim()
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return text
  try {
    return JSON.stringify(JSON.parse(trimmed), null, 2)
  } catch {
    return text
  }
}
