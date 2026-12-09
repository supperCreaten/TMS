/** 运单状态（与后端 TabulationStatus / 库表一致） */
export enum TabulationStatus {
  PendingDispatch = "pending_dispatch",
  PendingDepart = "pending_depart",
  InTransit = "in_transit",
  Signed = "signed",
  Canceled = "canceled",
  Exception = "exception",
}

export const TABULATION_STATUS_LABEL: Record<TabulationStatus, string> = {
  [TabulationStatus.PendingDispatch]: "待派车",
  [TabulationStatus.PendingDepart]: "待发车",
  [TabulationStatus.InTransit]: "运输中",
  [TabulationStatus.Signed]: "已签收",
  [TabulationStatus.Canceled]: "已取消",
  [TabulationStatus.Exception]: "异常",
}

export const TABULATION_STATUS_OPTIONS = (
  Object.values(TabulationStatus) as TabulationStatus[]
).map((value) => ({
  value,
  label: TABULATION_STATUS_LABEL[value],
}))

export const TABULATION_STATUS_TABS = [
  { label: "全部", value: "all" as const },
  ...TABULATION_STATUS_OPTIONS,
]

export function getTabulationStatusLabel(status?: string) {
  if (!status) return "-"
  return TABULATION_STATUS_LABEL[status as TabulationStatus] ?? status
}
