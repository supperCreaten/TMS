import { forwardRef, useImperativeHandle, useMemo, useState } from "react"
import { Button, Form, Space, type SubmitContext } from "tdesign-react"
import { ChevronDownIcon, ChevronUpIcon, RefreshIcon, SearchIcon } from "tdesign-icons-react"
import BasicForm from "@/components/BasicForm"
import type { FormConfig, SearchBoxProps, SearchBoxRef } from "@/interface"
import { cn } from "@/utils/methods"
import { DEFAULT_COLLAPSED_VISIBLE, DEFAULT_FIELDS_PER_ROW } from "./constants"

export type { SearchBoxProps, SearchBoxRef } from "@/interface"

/**
 * 在执行任务前后切换 loading 状态，确保 finally 中恢复。
 *
 * @param setLoading 设置 loading 的 state 更新函数
 * @param task 查询或重置等同步/异步任务
 */
async function withLoading(setLoading: (v: boolean) => void, task: () => void | Promise<void>) {
  setLoading(true)
  try {
    await task()
  } finally {
    setLoading(false)
  }
}

/**
 * 列表页搜索区：基于 BasicForm 渲染可展开/收起的筛选项，并提供查询与重置。
 *
 * @param props 表单配置、查询回调与工具栏扩展等
 * @param ref 转发底层 Form 实例，便于外部取值或校验
 * @returns 搜索表单与操作按钮区域
 */
const SearchBox = forwardRef<SearchBoxRef, SearchBoxProps>(function SearchBox(
  {
    formConfig,
    formProps,
    onSearch,
    onReset,
    extra,
    collapsedVisibleCount = DEFAULT_COLLAPSED_VISIBLE,
    fieldsPerRow = DEFAULT_FIELDS_PER_ROW,
    searchButtonText = "查询",
  },
  ref,
) {
  const [form] = Form.useForm()
  const [collapsed, setCollapsed] = useState(true)
  const [loading, setLoading] = useState(false)
  useImperativeHandle(ref, () => form, [form])

  const expandable = formConfig.length > collapsedVisibleCount
  const collapsedLayout = !expandable || collapsed
  const span = Math.max(1, Math.floor(12 / Math.max(1, fieldsPerRow)))

  const { className, labelWidth = 80, labelAlign = "right", ...restFormProps } = formProps ?? {}

  /** 按每行字段数计算 Col span，并在收起时隐藏超出项 */
  const searchFormConfig = useMemo<FormConfig[]>(
    () =>
      formConfig.map((item, index) => ({
        ...item,
        colProps: {
          span,
          ...item.colProps,
          className: cn(
            item.colProps?.className,
            collapsedLayout && index >= collapsedVisibleCount && "hidden",
          ),
        },
      })),
    [collapsedLayout, collapsedVisibleCount, formConfig, span],
  )

  const toolbar = (
    <Space size={8} breakLine={false}>
      {expandable ? (
        <Button
          theme="primary"
          variant="text"
          disabled={loading}
          suffix={collapsedLayout ? <ChevronDownIcon /> : <ChevronUpIcon />}
          onClick={() => setCollapsed((v) => !v)}
        >
          {collapsedLayout ? "展开" : "收起"}
        </Button>
      ) : null}
      <Button theme="primary" type="submit" icon={<SearchIcon />} loading={loading}>
        {searchButtonText}
      </Button>
      <Button
        variant="outline"
        icon={<RefreshIcon />}
        loading={loading}
        onClick={() =>
          void withLoading(setLoading, async () => {
            form.reset()
            onReset?.()
            await onSearch()
          })
        }
      >
        重置
      </Button>
      {extra}
    </Space>
  )

  return (
    <BasicForm
      form={form}
      formConfig={searchFormConfig}
      extra={toolbar}
      gutter={[16, 12]}
      reserveErrorSpace={false}
      labelWidth={labelWidth}
      labelAlign={labelAlign}
      className={cn("w-full", className)}
      onSubmit={async (ctx: SubmitContext) => {
        if (ctx.validateResult !== true) return
        await withLoading(setLoading, onSearch)
      }}
      {...restFormProps}
    />
  )
})

export default SearchBox
export { DEFAULT_COLLAPSED_VISIBLE, DEFAULT_FIELDS_PER_ROW } from "./constants"
