import { forwardRef, useImperativeHandle, useRef } from "react"
import { EnhancedTable, type EnhancedTableRef, type TableRowData } from "tdesign-react"
import type { BasicTableProps, BasicTableRef } from "@/interface"
import useTableQuery from "@/hooks/use-table-query"
import "./index.css"

export type { BasicTableRef, BasicTableProps } from "@/interface"
export { TABLE_LAYOUT_AUTO, TABLE_LAYOUT_FIXED } from "./tableProps"

const DEFAULT_SCROLL = { type: "virtual" as const, threshold: 30, rowHeight: 48, bufferSize: 10 }
const DEFAULT_LOADING_PROPS = {
  text: "数据加载中...",
  size: "medium" as const,
  showOverlay: true,
}

/**
 * 通用业务表格：固定表头 + flex 撑满高度 + 内置分页数据逻辑。
 * - 传 `request`：远程分页
 * - 不传 `request`：本地模式，通过 ref.setTableData / addRow 维护数据
 */
function BasicTableInner<T extends TableRowData>(props: BasicTableProps<T>, ref: React.ForwardedRef<BasicTableRef<T>>) {
  const {
    columns = [],
    rowKey = "id",
    request,
    searchParams,
    autoRequest = true,
    showPagination = true,
    height = "100%",
    tableProps,
  } = props
  const tableRef = useRef<EnhancedTableRef>(null)

  const {
    dataSource,
    loading,
    pagination,
    refresh,
    setTableData,
    addRow,
    addRows,
    updateRow,
    updateRowByKey,
    removeRow,
    removeRowByKey,
    getDataSource,
  } = useTableQuery<T>({
    request,
    searchParams,
    autoRequest,
    enablePagination: showPagination,
  })

  useImperativeHandle(
    ref,
    () => ({
      refresh,
      setTableData,
      addRow,
      addRows,
      updateRow,
      updateRowByKey,
      removeRow,
      removeRowByKey,
      getDataSource,
      getTable: () => tableRef.current,
    }),
    [refresh, setTableData, addRow, addRows, updateRow, updateRowByKey, removeRow, removeRowByKey, getDataSource],
  )

  const { height: tableHeight, ...restTableProps } = tableProps ?? {}

  return (
    <div className="basic-table flex h-full min-h-0 flex-1 flex-col">
      <EnhancedTable<T>
        ref={tableRef}
        rowKey={rowKey}
        columns={columns}
        height={tableHeight ?? height}
        data={dataSource}
        bordered
        cellEmptyContent="-"
        pagination={pagination}
        scroll={DEFAULT_SCROLL}
        {...restTableProps}
        loading={loading}
        loadingProps={DEFAULT_LOADING_PROPS}
      />
    </div>
  )
}

const BasicTable = forwardRef(BasicTableInner) as <T extends TableRowData>(
  props: BasicTableProps<T> & { ref?: React.ForwardedRef<BasicTableRef<T>> },
) => React.ReactElement

export default BasicTable
