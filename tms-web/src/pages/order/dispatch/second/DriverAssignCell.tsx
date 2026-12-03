import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from "react"
import { Select, type SelectValue } from "tdesign-react"
import type { DispatchCargoRow } from "../constants"

export type DriverSelectOption = { label: string; value: string | number }

export const DriverOptionsContext = createContext<DriverSelectOption[]>([])

type DriverAssignCellProps = {
  rowId: string | number
  value?: string | number
  selectedLabel?: string
  onCommit: (rowId: string | number, patch: Partial<DispatchCargoRow>) => void
}

/**
 * 表格内司机选择：
 * - options 来自弹窗级 Context，多行共享、不重建 columns
 * - 弹层关闭后再提交，避免选一项就整表重渲
 */
const DriverAssignCell = memo(function DriverAssignCell(props: DriverAssignCellProps) {
  const { rowId, value, selectedLabel, onCommit } = props
  const options = useContext(DriverOptionsContext)
  const [inner, setInner] = useState<string | number | undefined>(value)
  const popupOpenRef = useRef(false)
  const innerRef = useRef(inner)
  const valueRef = useRef(value)
  const onCommitRef = useRef(onCommit)
  const optionsRef = useRef(options)
  valueRef.current = value
  onCommitRef.current = onCommit
  optionsRef.current = options

  useEffect(() => {
    if (!popupOpenRef.current) {
      setInner(value)
      innerRef.current = value
    }
  }, [value])

  const mergedOptions = useMemo(() => {
    if (value == null || value === "") return options
    if (options.some((item) => item.value === value)) return options
    if (!selectedLabel) return options
    return [{ label: selectedLabel, value }, ...options]
  }, [options, selectedLabel, value])

  const commit = (next: string | number | undefined) => {
    if (next === valueRef.current) return
    valueRef.current = next
    const opt = optionsRef.current.find((item) => item.value === next)
    onCommitRef.current(rowId, {
      driverId: next,
      driverName: opt ? String(opt.label) : undefined,
    })
  }

  return (
    <Select
      clearable
      filterable
      placeholder="请选择司机"
      options={mergedOptions}
      value={inner}
      onChange={(val: SelectValue) => {
        const next = (val as string | number | undefined) ?? undefined
        innerRef.current = next
        setInner(next)
        if (!popupOpenRef.current) commit(next)
      }}
      onPopupVisibleChange={(open) => {
        popupOpenRef.current = open
        if (!open) commit(innerRef.current)
      }}
    />
  )
})

export default DriverAssignCell
