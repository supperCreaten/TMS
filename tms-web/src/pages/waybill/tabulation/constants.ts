import type { TagProps } from "tdesign-react"

/** 运单状态选项（与 tms_waybill.waybill_status 一致） */
export const TABULATION_STATUS_OPTIONS = [
  { label: "待派车", value: "pending_dispatch" },
  { label: "待发车", value: "pending_depart" },
  { label: "运输中", value: "in_transit" },
  { label: "已签收", value: "signed" },
  { label: "已取消", value: "canceled" },
  { label: "异常", value: "exception" },
]

/**
 * 运单状态 Tag 主题
 *
 * @param status 运单状态 code
 * @returns Tag theme
 */
export function getTabulationStatusTagTheme(status?: string): TagProps["theme"] {
  switch (status) {
    case "pending_dispatch":
    case "pending_depart":
      return "warning"
    case "in_transit":
      return "primary"
    case "signed":
      return "success"
    case "canceled":
      return "default"
    case "exception":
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
