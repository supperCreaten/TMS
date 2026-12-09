import type { OrderCargoItem } from "@/interface/order"

export interface ConsignmentRow {
  id: string
  contractNo: string
  orderId?: string
  orderNo?: string
  contractName: string
  /** 0待双方签署 1待甲方签署 2待乙方签署 3已签署 4变更中 5已作废 */
  contractStatus: string
  partyA: string
  partyB: string
  contractAmount: number
  contractStartTime: string
  contractEndTime: string
  customerQuote?: number
  remark?: string
  pdfUrl?: string
  evidenceNo?: string
  createBy?: string
  createTime?: string
}

/** 单方签署记录（对应后端 TmsCsgnContractSignVO） */
export interface ConsignmentSignRecord {
  /** 签署记录主键 */
  id?: string | number
  /** 合同主键 */
  contractId?: string | number
  /** A 甲方 / B 乙方 */
  party?: "A" | "B" | string
  /** 手写签名图路径 */
  signUrl?: string
  /** 电子章图路径 */
  sealUrl?: string
  /** 签署时间 */
  signTime?: string
  /** 签署人 */
  signBy?: string
}

/** 签署页聚合详情（对应后端 TmsCsgnContractSignDetailVO） */
export interface ConsignmentSignDetail extends ConsignmentRow {
  partyATaxNo?: string
  partyAAddress?: string
  partyAContact?: string
  partyAPhone?: string
  partyBTaxNo?: string
  partyBAddress?: string
  partyBContact?: string
  partyBPhone?: string
  originText?: string
  destinationText?: string
  senderAddress?: string
  receiverAddress?: string
  transportTypeText?: string
  expectArriveTime?: string
  /** 关联订单货物 */
  cargoList?: OrderCargoItem[]
  partyASign?: ConsignmentSignRecord
  partyBSign?: ConsignmentSignRecord
  partyASigned?: boolean
  partyBSigned?: boolean
}

/** 签署提交入参 */
export interface ConsignmentSignReq {
  /** 合同主键 */
  contractId: string | number
  /** A 甲方 / B 乙方 */
  party: "A" | "B"
  /** 手写签名 PNG data URL 或纯 base64 */
  signatureBase64: string
  /** 电子章（乙方可选） */
  sealBase64?: string
}
