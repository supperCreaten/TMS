import { useState } from "react"
import { Button, Space, Tag } from "tdesign-react"
import BasicDialog from "@/components/BasicDialog"
import type { DriverDetail, DriverDetailDialogProps } from "@/interface"
import {
  DRIVER_CERT_STATUS_OPTIONS,
  getDriverCertStatusTagTheme,
} from "../../constants"
import DriverDetailContent from "./DriverDetailContent"

export type { DriverDetailDialogProps } from "@/interface"

/**
 * 司机详情弹窗（只读）
 */
export default function DriverDetailDialog(props: DriverDetailDialogProps) {
  const { visible, driverId, onClose } = props
  const [detail, setDetail] = useState<DriverDetail | null>(null)

  return (
    <BasicDialog
      visible={visible}
      header={
        <Space align="center" size={8}>
          <span>司机详情</span>
          {detail?.certStatus ? (
            <Tag theme={getDriverCertStatusTagTheme(detail.certStatus)} variant="light">
              {detail.certStatusText ||
                DRIVER_CERT_STATUS_OPTIONS.find((item) => item.value === detail.certStatus)?.label ||
                detail.certStatus}
            </Tag>
          ) : null}
        </Space>
      }
      width={1200}
      footer={
        <Space>
          <Button variant="outline" onClick={() => onClose()}>
            关闭
          </Button>
        </Space>
      }
      onClose={() => onClose()}
    >
      <DriverDetailContent visible={visible} driverId={driverId} onLoaded={setDetail} />
    </BasicDialog>
  )
}
