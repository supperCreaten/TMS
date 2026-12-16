/** 运单状态（与后端 TabulationStatus / 库表一致） */
export enum TabulationStatus {
  PendingDispatch = "pending_dispatch",
  PendingDepart = "pending_depart",
  InTransit = "in_transit",
  PendingConfirm = "pending_confirm",
  Signed = "signed",
  Canceled = "canceled",
  Exception = "exception",
}

export const TABULATION_STATUS_LABEL: Record<TabulationStatus, string> = {
  [TabulationStatus.PendingDispatch]: "待派车",
  [TabulationStatus.PendingDepart]: "待发车",
  [TabulationStatus.InTransit]: "运输中",
  [TabulationStatus.PendingConfirm]: "待客户确认",
  [TabulationStatus.Signed]: "已签收",
  [TabulationStatus.Canceled]: "已取消",
  [TabulationStatus.Exception]: "异常",
}

/** 筛选项（不含「全部」） */
export const TABULATION_STATUS_OPTIONS = [
  { value: TabulationStatus.PendingDispatch, label: TABULATION_STATUS_LABEL[TabulationStatus.PendingDispatch] },
  { value: TabulationStatus.PendingDepart, label: TABULATION_STATUS_LABEL[TabulationStatus.PendingDepart] },
  { value: TabulationStatus.InTransit, label: TABULATION_STATUS_LABEL[TabulationStatus.InTransit] },
  { value: TabulationStatus.PendingConfirm, label: TABULATION_STATUS_LABEL[TabulationStatus.PendingConfirm] },
  { value: TabulationStatus.Signed, label: TABULATION_STATUS_LABEL[TabulationStatus.Signed] },
  { value: TabulationStatus.Canceled, label: TABULATION_STATUS_LABEL[TabulationStatus.Canceled] },
  { value: TabulationStatus.Exception, label: TABULATION_STATUS_LABEL[TabulationStatus.Exception] },
] as const

/** 列表状态 Tab：全部 + 各状态 */
export const TABULATION_STATUS_TABS = [
  { label: "全部", value: "all" as const },
  ...TABULATION_STATUS_OPTIONS,
] as const

/**
 * 仅用于列表筛选 Tab 等静态文案；业务展示请用后端 waybillStatusText。
 */
export function getTabulationStatusLabel(status?: string) {
  if (!status) return "-"
  return TABULATION_STATUS_LABEL[status as TabulationStatus] ?? status
}
