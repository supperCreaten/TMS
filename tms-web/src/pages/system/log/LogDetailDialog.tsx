import type { ReactNode } from "react"
import { Descriptions, Tag } from "tdesign-react"
import BasicDialog from "@/components/BasicDialog"
import { formatLogText } from "./constants"

/** 日志详情的一行 */
export interface LogDetailField {
  label: string
  value?: string | number | null
  /** 自定义内容，优先于 value。用于状态标签等 */
  content?: ReactNode
  /** 占用列数，长文本传满整行 */
  span?: number
  /** 长文本，按当前列数铺满并限制高度 */
  block?: boolean
}

interface LogDetailDialogProps {
  visible: boolean
  title: string
  loading?: boolean
  /** 一行几列。字段少时用 2 列，避免每个值被拉得太窄 */
  column?: number
  width?: number
  /** 表格上方的摘要，用来把账号、时间、结果先摆出来 */
  summary?: ReactNode
  fields: LogDetailField[]
  onClose: () => void
}

/**
 * 把空值和长文本收成描述表里的展示节点。
 *
 * @param field 详情字段
 * @returns 单元格内容
 */
function renderField(field: LogDetailField) {
  if (field.content != null) return field.content
  if (!field.block) {
    return field.value == null || field.value === "" ? "-" : field.value
  }
  return (
    <pre className="m-0 max-h-40 overflow-auto whitespace-pre-wrap break-all font-sans text-[13px] leading-5">
      {formatLogText(field.value == null ? "" : String(field.value))}
    </pre>
  )
}

/**
 * 日志详情。用带边框的描述表铺满弹窗，短字段多列，长字段单独成行。
 *
 * @param props 标题、列数和字段
 * @returns 只读详情弹窗
 */
export default function LogDetailDialog(props: LogDetailDialogProps) {
  const { visible, title, loading, column = 3, width = 920, summary, fields, onClose } = props

  return (
    <BasicDialog visible={visible} header={title} width={width} footer={false} onClose={onClose}>
      <div className={loading ? "pointer-events-none opacity-60" : undefined}>
        {summary}
        <Descriptions
          bordered
          size="small"
          column={column}
          tableLayout="auto"
          labelStyle={{ width: 112 }}
          items={fields.map((field) => ({
            label: field.label,
            span: field.span ?? (field.block ? column : 1),
            content: renderField(field),
          }))}
        />
      </div>
    </BasicDialog>
  )
}

/**
 * 成功 / 失败标签，详情表里替代纯文本。
 *
 * @param success 是否成功
 * @returns 状态标签
 */
export function logStatusTag(success: boolean) {
  return success ? (
    <Tag theme="success" variant="light">
      成功
    </Tag>
  ) : (
    <Tag theme="danger" variant="light">
      失败
    </Tag>
  )
}
