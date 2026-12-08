import { useCallback, useMemo, useRef, useState } from "react"
import { useSelector } from "react-redux"
import { AddIcon } from "tdesign-icons-react"
import { Button, DialogPlugin, Select, Tag, type TableProps } from "tdesign-react"
import { deleteDict, getDictPageQuery } from "@/api/dict"
import BasicTable, { TABLE_LAYOUT_AUTO, type BasicTableRef } from "@/components/BasicTable"
import InputText from "@/components/InputText"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import TableSection from "@/components/TableSection"
import type { DictDialogState, DictRow, FormConfig } from "@/interface"
import { getParams, showMessage } from "@/utils/methods"
import AddDict from "./components/AddDict"
import { DICT_STATUS_OPTIONS } from "./constants"

/**
 * 字典管理分页列表。明细只在新增/修改弹窗里按主键再查，列表不带字典项。
 *
 * @returns 字典管理页
 */
export default function DictPage() {
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<DictRow>>(null)
  const [dialog, setDialog] = useState<DictDialogState>({ visible: false, title: "" })
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const permissions = useSelector((state: { user: { permissions: string[] } }) => state.user.permissions)

  /**
   * 字典搜索项：名称、编码、状态。
   *
   * @returns 搜索 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "字典名称",
        name: "dictName",
        component: <InputText clearable placeholder="请输入字典名称" />,
      },
      {
        label: "字典编码",
        name: "dictCode",
        component: <InputText clearable placeholder="请输入字典编码" />,
      },
      {
        label: "状态",
        name: "status",
        component: <Select clearable placeholder="字典状态" options={DICT_STATUS_OPTIONS} />,
      },
    ],
    [],
  )

  /**
   * 字典列表列。操作列按按钮权限显示。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<DictRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 50, fixed: "left" },
      { title: "字典编号", colKey: "dictId", width: 100, align: "center", fixed: "left" },
      { title: "字典名称", colKey: "dictName", align: "center", minWidth: 140, ellipsis: true },
      { title: "字典编码", colKey: "dictCode", align: "center", minWidth: 160, ellipsis: true },
      {
        title: "状态",
        colKey: "status",
        width: 88,
        align: "center",
        cell: ({ row }) =>
          row.status === 0 || row.status === "0" ? (
            <Tag theme="primary" variant="light">
              正常
            </Tag>
          ) : (
            <Tag variant="light">停用</Tag>
          ),
      },
      { title: "备注", colKey: "remark", align: "center", minWidth: 140, ellipsis: true },
      { title: "创建时间", colKey: "createTime", align: "center", minWidth: 170, ellipsis: true },
      {
        title: "操作",
        colKey: "operation",
        width: 160,
        align: "center",
        fixed: "right",
        cell: ({ row }) => (
          <div className="flex flex-wrap items-center justify-center gap-1">
            {permissions.includes("system:dict:edit") && (
              <Button
                theme="primary"
                variant="text"
                onClick={() => setDialog({ visible: true, title: "修改字典", dictId: `${row.dictId}` })}
              >
                修改
              </Button>
            )}
            {permissions.includes("system:dict:delete") && (
              <Button theme="danger" variant="text" onClick={() => handleDelete([row.dictId], row.dictName)}>
                删除
              </Button>
            )}
          </div>
        ),
      },
    ],
    [permissions],
  )

  /**
   * 刷新字典列表并回到第一页。
   */
  const handleSearch = () => {
    setSelectedKeys([])
    void tableRef.current?.refresh({ resetCurrent: true })
  }

  /**
   * 确认后删除一条或多条字典。一次最多交给接口 200 条。
   *
   * @param ids 字典主键
   * @param name 单条删除时的名称
   */
  const handleDelete = (ids: Array<string | number>, name?: string) => {
    const dialogInstance = DialogPlugin.confirm({
      header: "提示",
      body: name ? `是否确认删除字典「${name}」？` : `是否确认删除选中的 ${ids.length} 条字典？`,
      onConfirm: async () => {
        try {
          await deleteDict({ ids })
          showMessage("删除成功", "success")
          dialogInstance.hide?.()
          setSelectedKeys([])
          void tableRef.current?.refresh()
        } catch {
          /* 请求层已提示 */
        }
      },
      onClose: () => dialogInstance.hide?.(),
    })
  }

  /**
   * 表格多选变更。
   *
   * @param keys 当前页选中主键
   */
  const onSelectChange = useCallback((keys: Array<string | number | bigint>) => {
    setSelectedKeys(keys as Array<string | number>)
  }, [])

  const tableProps = useMemo(
    () => ({
      ...TABLE_LAYOUT_AUTO,
      selectedRowKeys: selectedKeys,
      onSelectChange,
    }),
    [onSelectChange, selectedKeys],
  )

  return (
    <TableSection>
      <TableSection.Header>
        <SearchBox ref={searchRef} formConfig={formConfig} onSearch={handleSearch} />
      </TableSection.Header>
      <TableSection.ToolbarRight>
        {permissions.includes("system:dict:delete") && selectedKeys.length > 0 && (
          <Button theme="danger" variant="outline" onClick={() => handleDelete(selectedKeys)}>
            批量删除
          </Button>
        )}
        {permissions.includes("system:dict:add") && (
          <Button theme="primary" icon={<AddIcon />} onClick={() => setDialog({ visible: true, title: "新增字典" })}>
            新增
          </Button>
        )}
      </TableSection.ToolbarRight>
      <TableSection.Content>
        <BasicTable<DictRow>
          ref={tableRef}
          rowKey="dictId"
          columns={columns}
          request={getDictPageQuery}
          searchParams={() => getParams(searchRef.current?.getFieldsValue(true) ?? {})}
          tableProps={tableProps}
        />
        {dialog.visible && (
          <AddDict
            visible={dialog.visible}
            title={dialog.title}
            dictId={dialog.dictId}
            onClose={(submitted) => {
              setDialog({ visible: false, title: "" })
              if (submitted) void tableRef.current?.refresh()
            }}
          />
        )}
      </TableSection.Content>
    </TableSection>
  )
}
