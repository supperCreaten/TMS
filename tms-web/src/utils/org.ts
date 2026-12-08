/**
 * 平台内部固定公司 ID，与后端 OrgType.PLATFORM_ORG_ID 一致。公司名称用「平台内部」。
 */
export const PLATFORM_ORG_ID = 0

/**
 * 组织范围下拉选项：平台内部、客户、承运商。
 */
export const ORG_TYPE_OPTIONS = [
  { label: "平台内部", value: "platform" },
  { label: "客户", value: "customer" },
  { label: "承运商", value: "carrier" },
]

/**
 * 判断当前登录账号是否为平台操作员（非客户、非承运商）。
 *
 * @param companyType 登录用户组织类型
 * @returns 平台操作员为 true
 */
export function isPlatformOperator(companyType?: string) {
  return companyType !== "customer" && companyType !== "carrier"
}

/**
 * 将组织类型 code 转为展示文案。
 *
 * @param companyType 组织类型
 * @returns 中文标签，未知类型回退「平台内部」
 */
export function companyTypeLabel(companyType?: string) {
  if (companyType === "customer") return "客户"
  if (companyType === "carrier") return "承运商"
  return "平台内部"
}

/**
 * 平台操作员按所选组织类型生成查询范围。
 * 平台内部只带 companyType；客户、承运商未选公司时返回 null。
 *
 * @param platform 是否为平台操作员
 * @param companyType 所选组织类型
 * @param companyId 所选公司 ID
 * @returns 组织查询字段；不可查询时为 null；非平台操作员为空对象
 */
export function orgScopeQuery(platform: boolean, companyType?: string, companyId?: string | number) {
  if (!platform) return {} as Record<string, unknown>
  if (companyType === "customer" || companyType === "carrier") {
    if (companyId == null || companyId === "") return null
    return { companyType, companyId }
  }
  return { companyType: "platform" }
}

/**
 * 列表查询的组织条件。
 * 平台操作员：平台内部只传 companyType；客户、承运商再传所选公司 companyId。
 * 客户、承运商登录：只带本人 companyId，组织类型由服务端写入。
 *
 * @param platform 是否为平台操作员
 * @param loginOrgId 登录用户所属公司 ID
 * @param fields 搜索表单中的 companyType、companyId 等字段
 * @returns 合并进列表请求的组织参数
 */
export function pickListOrg(
  platform: boolean,
  loginOrgId: string | number | undefined,
  fields: { companyType?: unknown; companyId?: unknown } = {},
) {
  if (!platform) {
    return loginOrgId != null && loginOrgId !== "" ? { companyId: loginOrgId } : {}
  }
  const companyType =
    fields.companyType === "platform" || fields.companyType === "customer" || fields.companyType === "carrier"
      ? fields.companyType
      : ""
  if (companyType === "customer" || companyType === "carrier") {
    const selected = fields.companyId
    if (selected == null || selected === "" || selected === true || selected === false) return { companyType }
    return { companyType, companyId: selected as string | number }
  }
  if (companyType === "platform") return { companyType: "platform" }
  return {}
}

/**
 * 去掉表单里的组织字段后，按 pickListOrg 规则重新拼列表查询参数。
 *
 * @param platform 是否为平台操作员
 * @param loginOrgId 登录用户所属公司 ID
 * @param fields 完整搜索表单字段
 * @returns 剥离组织控件字段后的查询参数（含组织范围）
 */
export function mergeListOrg(
  platform: boolean,
  loginOrgId: string | number | undefined,
  fields: Record<string, unknown> = {},
) {
  const rest = { ...fields }
  const companyType = rest.companyType
  const selectedOrgId = rest.companyId
  delete rest.companyType
  delete rest.companyId
  return {
    ...rest,
    ...pickListOrg(platform, loginOrgId, { companyType, companyId: selectedOrgId }),
  }
}