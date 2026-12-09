/** 托运合同状态（与后端 ContractStatus / 库表一致） */
export enum ContractStatus {
  PendingBoth = "0",
  PendingA = "1",
  PendingB = "2",
  Signed = "3",
  Changing = "4",
  Voided = "5",
}

/** 托运合同签署方 */
export enum ContractParty {
  A = "A",
  B = "B",
}

export const CONTRACT_STATUS_LABEL: Record<ContractStatus, string> = {
  [ContractStatus.PendingBoth]: "待双方签署",
  [ContractStatus.PendingA]: "待甲方签署",
  [ContractStatus.PendingB]: "待乙方签署",
  [ContractStatus.Signed]: "已签署",
  [ContractStatus.Changing]: "变更中",
  [ContractStatus.Voided]: "已作废",
}

export const CONTRACT_STATUS_OPTIONS = (Object.values(ContractStatus) as ContractStatus[]).map((value) => ({
  value,
  label: CONTRACT_STATUS_LABEL[value],
}))

export const CONTRACT_STATUS_TABS = [
  { label: "全部", value: "all" as const },
  ...CONTRACT_STATUS_OPTIONS,
]

export function getContractStatusLabel(status?: string) {
  if (!status) return "-"
  return CONTRACT_STATUS_LABEL[status as ContractStatus] ?? status
}
