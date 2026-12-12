import { getParams } from "@/utils/methods"

/** 下拉选项 */
export type ResourceSelectOption = { label: string; value: string | number }

/** 手机号校验（必填） */
export const MOBILE_RULES = [
  { required: true, message: "请输入手机号码" },
  { pattern: /^1\d{10}$/, message: "请输入正确的手机号" },
]

/**
 * 触发浏览器下载 Blob
 *
 * @param blob 文件内容
 * @param filename 保存文件名
 */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

/**
 * 列表查询：把创建日期范围拆成 begin/end
 *
 * @param raw 搜索表单原始值
 * @returns 带 begin/end 的查询参数
 */
export function buildCreateTimeSearchParams(raw: Record<string, unknown> = {}) {
  const { createTimeRange, ...rest } = raw
  const params = getParams(rest)
  if (Array.isArray(createTimeRange) && createTimeRange.length === 2) {
    params.beginCreateTime = createTimeRange[0]
    params.endCreateTime = createTimeRange[1]
  }
  return params
}

/**
 * 司机分页行 → Select options
 *
 * @param rows 司机分页行
 * @returns Select 选项
 */
export function toDriverOptions(
  rows?: Array<{ driverId: string | number; driverName?: string; phone?: string }>,
): ResourceSelectOption[] {
  return (rows ?? []).map((item) => ({
    label: item.phone ? `${item.driverName}（${item.phone}）` : (item.driverName ?? "未知司机"),
    value: item.driverId,
  }))
}
/**
 * 公司字段提交：承运商场景下 companyId 与 carrierId 一致
 *
 * @param companyId 公司 id
 * @param companyName 公司名称（表单写入，后端仍会校验）
 * @returns 提交用的公司与承运商字段
 */
export function resolveCompanyFields(
  companyId: string | number | undefined | null,
  companyName?: string,
) {
  return {
    companyId: companyId ?? undefined,
    companyName: companyName || undefined,
    carrierId: companyId ?? undefined,
  }
}

/** 司机类型 */
export const DRIVER_TYPE_OPTIONS = [
  { label: "社会司机", value: "social" },
  { label: "公司司机", value: "company" },
]

/** 资质认证状态 */
export const DRIVER_CERT_STATUS_OPTIONS = [
  { label: "未提交", value: "none" },
  { label: "待审核", value: "pending" },
  { label: "已通过", value: "approved" },
  { label: "已驳回", value: "rejected" },
]

/** 认证状态 Tag 主题 */
export function getDriverCertStatusTagTheme(
  status?: string | null,
): "default" | "warning" | "success" | "danger" {
  if (status === "pending") return "warning"
  if (status === "approved") return "success"
  if (status === "rejected") return "danger"
  return "default"
}

/** 司机状态（与后端 DriverStatusEnum 一致，0 为空闲，可派车） */
export const DRIVER_STATUS_OPTIONS = [
  { label: "空闲", value: "0" },
  { label: "请假", value: "1" },
  { label: "休息", value: "2" },
  { label: "出车", value: "3" },
  { label: "停用", value: "4" },
]

/**
 * 按司机状态返回 Tag 主题色
 *
 * @param status 司机状态
 * @returns Tag theme
 */
export function getDriverStatusTagTheme(status?: string | number) {
  if (status === 0 || status === "0") return "success" as const
  if (status === 1 || status === "1") return "warning" as const
  if (status === 3 || status === "3") return "primary" as const
  if (status === 4 || status === "4") return "danger" as const
  return "default" as const
}

/** 合作状态 */
export const COOP_STATUS_OPTIONS = [
  { label: "启用", value: "0" },
  { label: "停用", value: "1" },
]

/** 结算方式 */
export const SETTLE_TYPE_OPTIONS = [
  { label: "现结", value: "cash" },
  { label: "月结", value: "monthly" },
  { label: "账期", value: "period" },
]

/** 客户级别 */
export const CUSTOMER_LEVEL_OPTIONS = [
  { label: "普通客户", value: "normal" },
  { label: "黄金客户", value: "gold" },
  { label: "钻石客户", value: "diamond" },
]

/** 客户标签 */
export const CUSTOMER_TAG_OPTIONS = [
  { label: "重点客户", value: "重点客户" },
  { label: "长期合作", value: "长期合作" },
  { label: "新客户", value: "新客户" },
  { label: "高净值", value: "高净值" },
]

/** 客户来源 */
export const CUSTOMER_SOURCE_OPTIONS = [
  { label: "线下拓展", value: "线下拓展" },
  { label: "线上获客", value: "线上获客" },
  { label: "转介绍", value: "转介绍" },
  { label: "招投标", value: "招投标" },
  { label: "其他", value: "其他" },
]

/** 所属行业（常用） */
export const INDUSTRY_OPTIONS = [
  { label: "制造业", value: "制造业" },
  { label: "批发零售", value: "批发零售" },
  { label: "电商", value: "电商" },
  { label: "食品生鲜", value: "食品生鲜" },
  { label: "建材家居", value: "建材家居" },
  { label: "电子电器", value: "电子电器" },
  { label: "服装纺织", value: "服装纺织" },
  { label: "其他", value: "其他" },
]

/** 承运商类型 */
export const CARRIER_TYPE_OPTIONS = [
  { label: "大件物流承运商", value: "大件物流承运商" },
  { label: "整车承运商", value: "整车承运商" },
  { label: "零担承运商", value: "零担承运商" },
  { label: "城配承运商", value: "城配承运商" },
  { label: "冷链承运商", value: "冷链承运商" },
  { label: "综合承运商", value: "综合承运商" },
]

/** 承运商评级 */
export const CARRIER_LEVEL_OPTIONS = [
  { label: "A", value: "A" },
  { label: "B", value: "B" },
  { label: "C", value: "C" },
]

/** 是否签订合同 */
export const CONTRACT_SIGNED_OPTIONS = [
  { label: "是", value: "1" },
  { label: "否", value: "0" },
]

/** 性别 */
export const GENDER_OPTIONS = [
  { label: "男", value: "0" },
  { label: "女", value: "1" },
]

/** 驾照类型 */
export const LICENSE_TYPE_OPTIONS = [
  { label: "A1", value: "A1" },
  { label: "A2", value: "A2" },
  { label: "A3", value: "A3" },
  { label: "B1", value: "B1" },
  { label: "B2", value: "B2" },
  { label: "C1", value: "C1" },
  { label: "C2", value: "C2" },
  { label: "C3", value: "C3" },
  { label: "C4", value: "C4" },
  { label: "C5", value: "C5" },
  { label: "C6", value: "C6" },
]

/** 车辆类型（行业常用车型） */
export const VEHICLE_TYPE_OPTIONS = [
  { label: "厢式车", value: "厢式车" },
  { label: "高栏车", value: "高栏车" },
  { label: "平板车", value: "平板车" },
  { label: "低栏车", value: "低栏车" },
  { label: "飞翼车", value: "飞翼车" },
  { label: "冷藏车", value: "冷藏车" },
  { label: "集装箱", value: "集装箱" },
  { label: "罐式车", value: "罐式车" },
]

/** 车辆长度（行业常用车长） */
export const VEHICLE_LENGTH_OPTIONS = [
  { label: "4.2米", value: "4.2米" },
  { label: "5.2米", value: "5.2米" },
  { label: "6.8米", value: "6.8米" },
  { label: "7.6米", value: "7.6米" },
  { label: "9.6米", value: "9.6米" },
  { label: "13米", value: "13米" },
  { label: "16.5米", value: "16.5米" },
  { label: "17.5米", value: "17.5米" },
]

/**
 * 按选项 value 取 label，找不到则回退原值
 *
 * @param options 选项列表
 * @param value 当前值
 * @returns 对应 label 或原值
 */
export function labelOf(options: Array<{ label: string; value: string }>, value?: string) {
  if (value == null || value === "") return "-"
  return options.find((o) => o.value === value)?.label ?? value
}
