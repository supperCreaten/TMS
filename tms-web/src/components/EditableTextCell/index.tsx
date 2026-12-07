import InputText from "@/components/InputText"
import { memo, useEffect, useRef, useState } from "react"
import type { EditableTextCellProps } from "@/interface"

export type { EditableTextCellProps, EditableTextCommitFn } from "@/interface"

/**
 * 可编辑文本单元格：输入使用本地 state，失焦或回车后再写回表格。
 *
 * 聚焦期间不同步外部 value，避免输入被打断。
 *
 * @param props 行标识、字段名、格式化规则与提交回调
 * @returns 表格内 InputText
 */
export const EditableTextCell = memo(function EditableTextCell(props: EditableTextCellProps) {
  const {
    rowId,
    field,
    value = "",
    placeholder = "请输入",
    inputRule,
    decimalPlaces,
    positive,
    textarea = false,
    filterSpace,
    maxlength,
    autosize = { minRows: 1, maxRows: 3 },
    onCommit,
  } = props
  const [inner, setInner] = useState(value)
  const focusedRef = useRef(false)
  const valueRef = useRef(value)
  const onCommitRef = useRef(onCommit)
  valueRef.current = value
  onCommitRef.current = onCommit

  useEffect(() => {
    if (!focusedRef.current) setInner(value)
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

  if (textarea) {
    return (
      <InputText
        textarea
        placeholder={placeholder}
        filterSpace={filterSpace ?? false}
        inputRule={inputRule}
        maxlength={maxlength}
        autosize={autosize}
        value={inner}
        onFocus={() => {
          focusedRef.current = true
        }}
        onChange={setInner}
        onBlur={(val) => {
          focusedRef.current = false
          const next = val ?? ""
          setInner(next)
          commit(next)
        }}
      />
    )
  }

  return (
    <InputText
      clearable
      placeholder={placeholder}
      inputRule={inputRule}
      decimalPlaces={decimalPlaces}
      positive={positive}
      maxlength={maxlength}
      value={inner}
      onFocus={() => {
        focusedRef.current = true
      }}
      onChange={setInner}
      onEnter={(val) => {
        const next = val ?? ""
        setInner(next)
        commit(next)
      }}
      onBlur={(val) => {
        focusedRef.current = false
        const next = val ?? ""
        setInner(next)
        commit(next)
      }}
    />
  )
})

export default EditableTextCell
