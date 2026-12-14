import { useState } from "react"
import { Space, Tag } from "tdesign-react"
import { approveDriverCert, rejectDriverCert } from "@/api/driver"
import AuditDialog from "@/components/AuditDialog"
import type { DriverAuditDialogProps, DriverDetail } from "@/interface"
import { showMessage } from "@/utils/methods"
import { DRIVER_CERT_STATUS_OPTIONS, getDriverCertStatusTagTheme } from "../../constants"
import DriverDetailContent from "./DriverDetailContent"

export type { DriverAuditDialogProps } from "@/interface"

/**
 * 司机资质审核：详情内容 + 公共审核弹窗
 */
export default function DriverAuditDialog(props: DriverAuditDialogProps) {
  const { visible, driverId, onClose } = props
  const [detail, setDetail] = useState<DriverDetail | null>(null)

  return (
    <AuditDialog
      visible={visible}
      width={1200}
      header={
        <Space align="center" size={8}>
          <span>司机审核</span>
          {detail?.certStatus ? (
            <Tag theme={getDriverCertStatusTagTheme(detail.certStatus)} variant="light">
              {detail.certStatusText ||
                DRIVER_CERT_STATUS_OPTIONS.find((item) => item.value === detail.certStatus)?.label ||
                detail.certStatus}
            </Tag>
          ) : null}
        </Space>
      }
      onClose={onClose}
      onApprove={async () => {
        await approveDriverCert(driverId)
        showMessage("已通过认证", "success")
      }}
      onReject={async ({ remark }) => {
        await rejectDriverCert({ driverId, rejectReason: remark })
        showMessage("已驳回", "success")
      }}
    >
      <DriverDetailContent visible={visible} driverId={driverId} onLoaded={setDetail} />
    </AuditDialog>
  )
}
