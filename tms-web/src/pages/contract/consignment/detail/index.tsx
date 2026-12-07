import BasicDialog from "@/components/BasicDialog"
import BaseInfo from "../components/baseInfo"
import { ConsignmentRow } from "@/interface/contract/consignment"
export default function ConsignmentDetail(props: {
  contractInfo: Partial<ConsignmentRow> & { open: boolean }
  onClose: () => void
}) {
  const { contractInfo, onClose } = props 
  return (
    <BasicDialog width={1000} header="委托合同详情" visible={contractInfo.open} onCancel={onClose} confirmBtn={null}>
      <BaseInfo />
    </BasicDialog>
  )
}
