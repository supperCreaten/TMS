/** 平台内部固定公司 ID，与后端 OrgType.PLATFORM_ORG_ID 一致。公司名称用「平台内部」。 */
export const PLATFORM_ORG_ID = 0

/** 组织范围。平台内部只按组织类型过滤；客户、承运商未选公司时先不查。 */

export const ORG_TYPE_OPTIONS = [
  { label: "平台内部", value: "platform" },
  { label: "客户", value: "customer" },
  { label: "承运商", value: "carrier" },
]

export function isPlatformOperator(companyType?: string) {
  return companyType !== "customer" && companyType !== "carrier"
}

export function companyTypeLabel(companyType?: string) {
  if (companyType === "customer") return "客户"
  if (companyType === "carrier") return "承运商"
  return "平台内部"
}

/** 平台操作员按所选类型过滤。平台内部只带 companyType；客户、承运商未选公司时返回 null。 */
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
 */
export function pickListOrg(
  platform: boolean,
  loginOrgId: string | number | undefined,
  fields: Record<string, unknown> = {},
) {
  if (!platform) {
    return loginOrgId != null && loginOrgId !== "" ? { companyId: loginOrgId } : {}
  }
  const companyType = typeof fields.companyType === "string" ? fields.companyType : ""
  if (companyType === "customer" || companyType === "carrier") {
    const selected = fields.companyId
    if (selected == null || selected === "") return { companyType }
    return { companyType, companyId: selected }
  }
  if (companyType === "platform") return { companyType: "platform" }
  return {}
}

/** 去掉表单里的组织字段后，按上面的规则重新拼查询参数。 */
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
