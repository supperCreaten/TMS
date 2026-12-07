import { memo, useEffect, useRef, useState } from "react"
import { Select, type SelectOption, type SelectProps, type SelectValue } from "tdesign-react"

/**
 * 可编辑单元格提交回调：按行 id 写入字段 patch。
 */
export type EditableSelectCommitFn = (rowId: string | number, patch: Record<string, string>) => void

type EditableSelectCellProps = {
  rowId: string | number
  field: string
  value?: string
  options: SelectOption[]
  placeholder?: string
  onCommit: EditableSelectCommitFn
} & Omit<SelectProps, "value" | "onChange" | "options">

/**
 * 可编辑下拉单元格：选项变更先写本地 state，弹层关闭后再提交表格，减少整表重渲染。
 *
 * @param props 行标识、字段名、选项与提交回调
 * @returns 表格内 Select
 */
export const EditableSelectCell = memo(function EditableSelectCell(props: EditableSelectCellProps) {
  const { rowId, field, value = "", options, placeholder = "请选择", onCommit, ...selectProps } = props
  const [inner, setInner] = useState<string | undefined>(value || undefined)
  const popupOpenRef = useRef(false)
  const innerRef = useRef(inner)
  const valueRef = useRef(value)
  const onCommitRef = useRef(onCommit)
  valueRef.current = value
  onCommitRef.current = onCommit

  useEffect(() => {
    if (!popupOpenRef.current) {
      const next = value || undefined
      setInner(next)
      innerRef.current = next
    }
  }, [value])

  /**
   * 值相对上次提交有变化时通知表格更新行数据。
   *
   * @param next 待提交的字段值
   */
  const commit = (next: string) => {
    if (next === valueRef.current) return
    valueRef.current = next
    onCommitRef.current(rowId, { [field]: next })
  }

  return (
    <Select
      clearable
      {...selectProps}
      placeholder={placeholder}
      options={options}
      value={inner}
      onChange={(val: SelectValue) => {
        const next = (val as string) ?? ""
        const normalized = next || undefined
        innerRef.current = normalized
        setInner(normalized)
        if (!popupOpenRef.current) commit(next)
      }}
      onPopupVisibleChange={(open) => {
        popupOpenRef.current = open
        if (!open) commit(innerRef.current ?? "")
      }}
    />
  )
})

export default EditableSelectCell
