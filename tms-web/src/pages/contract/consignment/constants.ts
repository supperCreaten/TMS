import { createContext } from "react"
import type { ConsignmentRow } from "@/interface/contract/consignment"
export type ContractInfoContextValue = Partial<ConsignmentRow> & {
  open: boolean
  onClose: () => void
}

/** 合同状态选项 */
export const contractStatusType = [
  { label: "草稿", value: "0" },
  { label: "待签署", value: "1" },
  { label: "已签署", value: "2" },
  { label: "变更中", value: "3" },
  { label: "已作废", value: "4" },
]

export const ContractInfoContext = createContext<ContractInfoContextValue | null>(null)
