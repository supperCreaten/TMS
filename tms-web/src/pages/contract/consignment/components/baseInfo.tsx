import { getCsgnContractDetail } from "@/api/contract"
import BasicDescriptions from "@/components/BasicDescriptions"
import type { BasicDescriptionsItem } from "@/interface"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import { pickFormValues } from "@/utils/form"
import { useContext, useEffect, useMemo, useState } from "react"
import { ContractInfoContext } from "../constants"
import { useSearchParams } from "react-router-dom"

export default function BaseInfo() {
  const [detailInfo, setDetailInfo] = useState<Partial<ConsignmentRow> & { remark?: string }>({})
  const context = useContext(ContractInfoContext)
  const [searchParams] = useSearchParams()
  const contractInfo = useMemo(() => {
    if (searchParams.get("id")) {
      return { id: searchParams.get("id") }
    }
    return context
  }, [context, searchParams.get("id")])
  const items = useMemo<BasicDescriptionsItem[]>(
    () => [
      { label: "合同编号", content: detailInfo?.contractNo },
      { label: "合同名称", content: detailInfo?.contractName },
      { label: "关联订单号", content: detailInfo?.orderNo },
      { label: "甲方", content: detailInfo?.partyA },
      { label: "乙方", content: detailInfo?.partyB },
      { label: "合同金额", content: <>{detailInfo?.contractAmount != null ? `${detailInfo?.contractAmount}元` : "-"}</> },
      { label: "客户报价", content: detailInfo?.customerQuote },
      { label: "合同开始时间", content: detailInfo?.contractStartTime },
      { label: "合同结束时间", content: detailInfo?.contractEndTime },
      { label: "备注", content: detailInfo?.remark },
    ],
    [detailInfo],
  )

  useEffect(() => {
    const getContractInfo = async () => {
      if (!contractInfo?.id) return
      const data = await getCsgnContractDetail(contractInfo.id)
      const fields = {
        contractNo: undefined,
        contractName: undefined,
        orderNo: undefined,
        partyA: undefined,
        partyB: undefined,
        contractAmount: undefined,
        customerQuote: undefined,
        contractStartTime: undefined,
        contractEndTime: undefined,
        remark: undefined,
      } as Partial<ConsignmentRow> & { remark?: string }
      setDetailInfo(pickFormValues(fields, data))
    }
    getContractInfo()
  }, [contractInfo?.id])

  if (!contractInfo) return null

  return <BasicDescriptions items={items} column={3} labelWidth={120} />
}
