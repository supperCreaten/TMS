import BasicDialog from "@/components/BasicDialog"
import BaseInfo from "../components/baseInfo"
import { useContext } from "react"
import { ContractInfoContext } from "../constants"
export default function ConsignmentDetail() {
  const contractInfo = useContext(ContractInfoContext)
  if (!contractInfo) return null
  return (
    <BasicDialog width={1200} header="委托合同详情" visible={contractInfo.open} onClose={contractInfo.onClose} confirmBtn={null}>
      <BaseInfo />
    </BasicDialog>
  )
}
