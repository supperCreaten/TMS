import { useState } from "react"
import { Button, DialogPlugin, InputNumber } from "tdesign-react"
import { DeleteIcon } from "tdesign-icons-react"
import BasicDialog from "@/components/BasicDialog"

interface CleanLogButtonProps {
  /** 传入保留天数；不传表示清空全部 */
  onClean: (days?: number) => Promise<void>
}

/**
 * 日志清理按钮。默认按天数分批删除，清空全部需要再确认一次。
 *
 * @param props.onClean 调用清理接口
 * @returns 清理按钮和天数弹窗
 */
export default function CleanLogButton(props: CleanLogButtonProps) {
  const { onClean } = props
  const [visible, setVisible] = useState(false)
  const [days, setDays] = useState(30)
  const [submitting, setSubmitting] = useState(false)

  /**
   * 按天数清理。天数必须大于 0，避免误走清空全部。
   */
  const handleCleanByDays = async () => {
    if (!days || days < 1) return
    setSubmitting(true)
    try {
      await onClean(days)
      setVisible(false)
    } finally {
      setSubmitting(false)
    }
  }

  /**
   * 清空全部日志，二次确认后再调用接口。
   */
  const handleCleanAll = () => {
    const dialog = DialogPlugin.confirm({
      header: "清空全部日志",
      body: "将删除全部日志，且不能恢复。确认继续？",
      onConfirm: async () => {
        setSubmitting(true)
        try {
          await onClean()
          dialog.hide?.()
          setVisible(false)
        } finally {
          setSubmitting(false)
        }
      },
      onClose: () => dialog.hide?.(),
    })
  }

  return (
    <>
      <Button theme="danger" variant="outline" icon={<DeleteIcon />} onClick={() => setVisible(true)}>
        清理
      </Button>
      <BasicDialog
        visible={visible}
        header="清理日志"
        width={420}
        confirmText="按天数清理"
        confirmLoading={submitting}
        onClose={() => setVisible(false)}
        onConfirm={() => void handleCleanByDays()}
      >
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <span>删除</span>
            <InputNumber
              min={1}
              max={3650}
              theme="normal"
              value={days}
              onChange={(value) => {
                const parsed = +`${value ?? ""}`
                setDays((parsed > 0 && parsed) || 1)
              }}
            />
            <span>天前的日志</span>
          </div>
          <Button theme="danger" variant="text" disabled={submitting} onClick={handleCleanAll}>
            清空全部
          </Button>
        </div>
      </BasicDialog>
    </>
  )
}
