import { createContext } from "react"
import type { ConsignmentRow } from "@/interface/contract/consignment"
import {
  ContractStatus,
  CONTRACT_STATUS_OPTIONS,
  CONTRACT_STATUS_TABS,
  getContractStatusLabel,
} from "@/interface/contract/status"

export type ContractInfoContextValue = Partial<ConsignmentRow> & {
  open: boolean
  onClose: () => void
}

export {
  ContractStatus,
  CONTRACT_STATUS_OPTIONS,
  CONTRACT_STATUS_TABS,
  getContractStatusLabel,
}

/** 合同状态选项（兼容旧命名） */
export const contractStatusType = CONTRACT_STATUS_OPTIONS

export const ContractInfoContext = createContext<ContractInfoContextValue | null>(null)
