export interface ConsignmentRow {
  id: string
  contractNo: string
  orderId?: string
  orderNo?: string
  contractName: string
  /** 0草稿 1待签署 2已签署 3变更中 4已作废 */
  contractStatus: string
  partyA: string
  partyB: string
  contractAmount: number
  contractStartTime: string
  contractEndTime: string
  customerQuote?: number
  createBy?: string
  createTime?: string
}
