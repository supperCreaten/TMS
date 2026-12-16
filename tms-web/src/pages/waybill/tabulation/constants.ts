import type { TagProps } from "tdesign-react"
import {
  TabulationStatus,
  TABULATION_STATUS_OPTIONS,
  TABULATION_STATUS_TABS,
  getTabulationStatusLabel,
} from "@/interface/tabulation/status"

export {
  TabulationStatus,
  TABULATION_STATUS_OPTIONS,
  TABULATION_STATUS_TABS,
  getTabulationStatusLabel,
}

/**
 * 运单状态 Tag 主题
 *
 * @param status 运单状态 code
 * @returns Tag theme
 */
export function getTabulationStatusTagTheme(status?: string): TagProps["theme"] {
  switch (status) {
    case TabulationStatus.PendingDispatch:
    case TabulationStatus.PendingDepart:
      return "warning"
    case TabulationStatus.InTransit:
      return "primary"
    case TabulationStatus.PendingConfirm:
      return "warning"
    case TabulationStatus.Signed:
      return "success"
    case TabulationStatus.Canceled:
      return "default"
    case TabulationStatus.Exception:
      return "danger"
    default:
      return "default"
  }
}

/**
 * 下载 blob 文件
 *
 * @param blob 文件内容
 * @param fileName 保存文件名
 */
export function downloadBlob(blob: Blob, fileName: string) {
  const url = window.URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = fileName
  link.click()
  window.URL.revokeObjectURL(url)
}
