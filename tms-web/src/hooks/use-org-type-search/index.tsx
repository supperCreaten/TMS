import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react"
import { Select } from "tdesign-react"
import api from "@/api"
import type { FormConfig, SearchBoxRef } from "@/interface"
import { mergeListOrg, ORG_TYPE_OPTIONS, pickListOrg } from "@/utils/org"

type CompanyOption = { label: string; value: string }
type ExternalType = "customer" | "carrier"

function externalType(companyType?: string): ExternalType | undefined {
  return companyType === "customer" || companyType === "carrier" ? companyType : undefined
}

async function loadCompanyOptions(type: ExternalType): Promise<CompanyOption[]> {
  const rows =
    type === "carrier"
      ? (
          (
            await api.carrierPageQuery<{ carrierId: string | number; carrierName?: string }>({
              pageNum: 1,
              pageSize: 500,
            })
          )?.rows ?? []
        ).map((item) => ({ label: String(item.carrierName ?? ""), value: String(item.carrierId) }))
      : ((await api.customerAllQuery()) ?? []).map((item) => ({
          label: String(item.customerName ?? ""),
          value: String(item.customerId),
        }))
  return rows.filter((item) => item.label && item.value)
}

/** 平台操作员的组织类型查询。选客户或承运商时再出现公司，点查询后才按条件搜索。 */
export function useOrgTypeSearch(
  platform: boolean,
  loginCompanyId: string | number | undefined,
  searchRef: RefObject<SearchBoxRef | null>,
) {
  const [companyType, setCompanyType] = useState<string>()
  const [companyOptions, setCompanyOptions] = useState<CompanyOption[]>([])
  const optionCache = useRef<Partial<Record<ExternalType, CompanyOption[]>>>({})
  const external = externalType(companyType)

  useEffect(() => {
    if (!platform || !external) {
      setCompanyOptions([])
      return
    }
    const cached = optionCache.current[external]
    if (cached) {
      setCompanyOptions(cached)
      return
    }
    let cancelled = false
    void loadCompanyOptions(external)
      .then((options) => {
        optionCache.current[external] = options
        if (!cancelled) setCompanyOptions(options)
      })
      .catch(() => {
        if (!cancelled) setCompanyOptions([])
      })
    return () => {
      cancelled = true
    }
  }, [platform, external])

  const fields = useMemo<FormConfig[]>(() => {
    if (!platform) return []
    const list: FormConfig[] = [
      {
        label: "组织类型",
        name: "companyType",
        component: <Select clearable placeholder="请选择组织类型" options={ORG_TYPE_OPTIONS} />,
      },
    ]
    if (!external) return list
    list.push({
      label: external === "carrier" ? "承运商" : "客户",
      name: "companyId",
      component: (
        <Select
          clearable
          filterable
          placeholder={external === "carrier" ? "请选择承运商" : "请选择客户"}
          options={companyOptions}
        />
      ),
    })
    return list
  }, [companyOptions, external, platform])

  const onValuesChange = useCallback(
    (changed: Record<string, unknown>) => {
      if (!("companyType" in changed)) return
      setCompanyType(changed.companyType ? String(changed.companyType) : undefined)
      searchRef.current?.setFieldsValue({ companyId: undefined })
    },
    [searchRef],
  )

  const reset = useCallback(() => setCompanyType(undefined), [])

  const merge = useCallback(
    (formFields: Record<string, unknown> = {}) => mergeListOrg(platform, loginCompanyId, formFields),
    [platform, loginCompanyId],
  )

  const scope = useCallback(
    (formFields: Record<string, unknown> = {}) => pickListOrg(platform, loginCompanyId, formFields),
    [platform, loginCompanyId],
  )

  return { fields, onValuesChange, reset, merge, scope }
}
