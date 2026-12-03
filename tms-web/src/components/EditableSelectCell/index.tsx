import { memo, useEffect, useRef, useState } from "react"
import { Select, type SelectOption, type SelectProps, type SelectValue } from "tdesign-react"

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
 * 可编辑下拉单元格：选项变更先写本地，弹层关闭后再提交表格，减少整表重渲。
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
