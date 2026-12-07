import { useState, type MouseEvent, type ReactNode } from "react"
import { Button, Dialog, type DialogProps } from "tdesign-react"
import { clsx } from "clsx"
import type { BasicDialogProps } from "@/interface"
import "./index.css"

export type { BasicDialogProps } from "@/interface"

/**
 * 将 Dialog header 配置渲染为带统一标题样式的节点。
 *
 * @param header TDesign Dialog 的 header 配置
 * @returns 渲染后的 header 节点，false 表示不展示
 */
function renderHeader(header: DialogProps["header"]): ReactNode {
  if (header === false || header == null) return false
  if (header === true) return true
  if (typeof header === "string" || typeof header === "number") {
    return (
      <div className="basic-dialog__header-inner">
        <span className="basic-dialog__title">{header}</span>
      </div>
    )
  }
  return <div className="basic-dialog__header-inner">{header as ReactNode}</div>
}

/**
 * 业务弹窗封装：统一头尾样式，支持 onSubmit 异步确认 loading 与自定义页脚。
 *
 * @param props 可见性、标题、确认取消回调及 Dialog 透传属性
 * @returns TDesign Dialog 实例
 */
export default function BasicDialog(props: BasicDialogProps) {
  const {
    visible,
    header,
    children,
    footer,
    onClose,
    onSubmit,
    onConfirm,
    confirmLoading: confirmLoadingProp,
    confirmText = "确认",
    cancelText = "取消",
    dialogClassName,
    destroyOnClose = true,
    placement = "center",
    /** 头像裁剪等体内拖拽场景需传 false，否则会抢指针 */
    draggable = true,
    closeOnEscKeydown = false,
    closeOnOverlayClick = false,
    ...rest
  } = props

  const [innerLoading, setInnerLoading] = useState(false)
  const confirmLoading = confirmLoadingProp ?? (onSubmit ? innerLoading : undefined)

  /** 优先执行 onSubmit（带内部 loading），否则委托 onConfirm */
  const handleConfirm = async (e: MouseEvent<HTMLElement>) => {
    if (onSubmit) {
      setInnerLoading(true)
      try {
        await onSubmit()
      } finally {
        setInnerLoading(false)
      }
      return
    }
    await onConfirm?.({ e: e as MouseEvent<HTMLButtonElement> })
  }

  /** 取消按钮：以 cancel 触发来源通知 onClose */
  const handleCancel = (e: MouseEvent<HTMLElement>) => {
    onClose?.({ e: e as unknown as MouseEvent<HTMLDivElement>, trigger: "cancel" })
  }

  const resolvedFooter: DialogProps["footer"] =
    footer === false
      ? false
      : footer !== undefined && footer !== true
        ? <div className="basic-dialog__footer-inner">{footer as ReactNode}</div>
        : (
          <div className="basic-dialog__footer-inner">
            <Button variant="outline" onClick={handleCancel}>
              {cancelText}
            </Button>
            <Button theme="primary" loading={Boolean(confirmLoading)} onClick={(e) => void handleConfirm(e)}>
              {confirmText}
            </Button>
          </div>
        )

  return (
    <Dialog
      {...rest}
      visible={visible}
      header={renderHeader(header)}
      footer={resolvedFooter}
      dialogClassName={clsx("basic-dialog", dialogClassName)}
      destroyOnClose={destroyOnClose}
      placement={placement}
      draggable={draggable}
      closeOnEscKeydown={closeOnEscKeydown}
      closeOnOverlayClick={closeOnOverlayClick}
      confirmBtn={null}
      cancelBtn={null}
      onClose={onClose}
    >
      <div className="basic-dialog__body-inner">{children}</div>
    </Dialog>
  )
}
