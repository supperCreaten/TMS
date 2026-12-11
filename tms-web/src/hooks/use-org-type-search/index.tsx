import { useCallback, useMemo, useState, type RefObject } from "react"
import { Select } from "tdesign-react"
import { carrierPageQuery } from "@/api/carrier"
import { customerPageQuery } from "@/api/customer"
import PaginationSelect from "@/components/PaginationSelect"
import type { FormConfig, SearchBoxRef } from "@/interface"
import { mergeListOrg, ORG_TYPE_OPTIONS, pickListOrg } from "@/utils/org"
import { useSelector } from "react-redux"
import { CARRIER, CUSTOMER } from "@/utils/enum/company"

type ExternalType = "customer" | "carrier"

function externalType(companyType?: string): ExternalType | undefined {
  return ((companyType === "customer" || companyType === "carrier") && companyType) || undefined
}

/** 平台操作员的组织类型查询。选客户或承运商时再出现公司，点查询后才按条件搜索。 */
export function useOrgTypeSearch(
  platform: boolean,
  loginCompanyId: string | number | undefined,
  searchRef: RefObject<SearchBoxRef | null>,
) {
  const [companyType, setCompanyType] = useState<string>()
  const external = externalType(companyType)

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

    if (external === "carrier") {
      list.push({
        label: "承运商",
        name: "companyId",
        component: (
          <PaginationSelect
            request={(params) =>
              carrierPageQuery<{ carrierId: string | number; carrierName?: string }>({
                ...params,
                status: "0",
              })
            }
            labelKey="carrierName"
            valueKey="carrierId"
            idKey="carrierId"
            placeholder="请选择承运商"
            getTextFieldValue={(value) => {
              searchRef.current?.setFieldsValue({
                companyId: value != null && value !== "" ? `${value}` : undefined,
              })
            }}
          />
        ),
      })
    } else {
      list.push({
        label: "客户",
        name: "companyId",
        component: (
          <PaginationSelect
            request={(params) =>
              customerPageQuery<{ customerId: string | number; customerName?: string }>({
                ...params,
                status: "0",
              })
            }
            labelKey="customerName"
            valueKey="customerId"
            idKey="customerId"
            placeholder="请选择客户"
            getTextFieldValue={(value) => {
              searchRef.current?.setFieldsValue({
                companyId: value != null && value !== "" ? `${value}` : undefined,
              })
            }}
          />
        ),
      })
    }
    return list
  }, [external, platform, searchRef])

  const onValuesChange = useCallback(
    (changed: Record<string, unknown>) => {
      if (!("companyType" in changed)) return
      setCompanyType(changed.companyType ? `${changed.companyType}` : undefined)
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
export function useOrgType() {
  const userInfo = useSelector((state: { user: { userInfo: Record<string, unknown> } }) => state.user.userInfo)
  const isCustomer = useMemo(() => CUSTOMER === userInfo?.companyType, [userInfo])
  const isCarrier = useMemo(() => CARRIER === userInfo?.companyType, [userInfo])
  return { isCustomer, isCarrier }
}
