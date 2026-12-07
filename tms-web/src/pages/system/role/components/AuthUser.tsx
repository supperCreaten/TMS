import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Button, type TableProps } from "tdesign-react"
import { SaveIcon } from "tdesign-icons-react"
import { getUserConfig, getRoleDetail, setUserConfig } from "@/api/role"
import { getUserList } from "@/api/user"
import BasicDialog from "@/components/BasicDialog"
import BasicTable, { type BasicTableRef } from "@/components/BasicTable"
import SearchBox, { type SearchBoxRef } from "@/components/SearchBox"
import type { AuthUserProps, FormConfig, RoleUserRow } from "@/interface"
import { getParams, showMessage } from "@/utils/methods"
import InputText from "@/components/InputText"

export type { AuthUserProps } from "@/interface"

/**
 * 为角色批量分配用户的弹窗。
 *
 * @param props 角色 ID、名称与关闭回调
 * @returns 分配用户弹窗 JSX
 */
export default function AuthUser(props: AuthUserProps) {
  const { visible, roleId, roleName, onClose } = props
  const searchRef = useRef<SearchBoxRef>(null)
  const tableRef = useRef<BasicTableRef<RoleUserRow>>(null)
  const [selectedKeys, setSelectedKeys] = useState<Array<string | number>>([])
  const [saving, setSaving] = useState(false)
  const [orgQuery, setOrgQuery] = useState<Record<string, unknown> | null>(null)

  /**
   * 弹窗内用户搜索表单配置。
   *
   * @returns 搜索 formConfig
   */
  const formConfig = useMemo<FormConfig[]>(
    () => [
      {
        label: "账号",
        name: "userName",
        component: <InputText clearable placeholder="请输入账号" />,
      },
      {
        label: "昵称",
        name: "nickName",
        component: <InputText clearable placeholder="请输入昵称" />,
      },
    ],
    [],
  )

  /**
   * 可分配用户列表列定义。
   *
   * @returns 表格 columns
   */
  const columns = useMemo<TableProps<RoleUserRow>["columns"]>(
    () => [
      { colKey: "row-select", type: "multiple", width: 48 },
      { title: "账号", colKey: "userName", ellipsis: true, cell: ({ row }) => row.userName || row.account || "-" },
      { title: "昵称", colKey: "nickName", ellipsis: true },
    ],
    [],
  )

  /**
   * 加载角色已关联用户并回填表格多选。
   */
  const loadSelectedUsers = useCallback(async () => {
    if (!roleId) return
    try {
      const res = (await getUserConfig({ roleId })) || { rows: [] }
      const rows = Array.isArray(res) ? res : Array.isArray(res.rows) ? res.rows : []
      setSelectedKeys(rows.map((item) => String(item.userId)))
    } catch {
      setSelectedKeys([])
    }
  }, [roleId])

  useEffect(() => {
    if (!visible || !roleId) {
      setOrgQuery(null)
      return
    }
    let cancelled = false
    const loadOrg = async () => {
      const data = (await getRoleDetail({ roleId })) || {}
      if (cancelled) return
      const companyType = data.companyType || "platform"
      setOrgQuery({
        companyType,
        ...(companyType === "customer" || companyType === "carrier" ? { companyId: data.companyId } : {}),
      })
    }
    void loadOrg()
    void loadSelectedUsers()
    return () => {
      cancelled = true
    }
  }, [visible, roleId, loadSelectedUsers])

  /**
   * 保存角色与用户的多选绑定关系。
   */
  const handleSave = async () => {
    if (!selectedKeys.length) {
      showMessage("请选择用户", "warning")
      return
    }
    setSaving(true)
    try {
      await setUserConfig({
        roleId,
        userList: selectedKeys,
      })
      showMessage("用户分配保存成功", "success")
      onClose()
    } finally {
      setSaving(false)
    }
  }

  /**
   * 同步表格多选 userId 列表。
   *
   * @param keys 选中行主键
   */
  const onSelectChange = useCallback((keys: Array<string | number | bigint>) => {
    setSelectedKeys(keys as Array<string | number>)
  }, [])

  /**
   * 用户选择表格受控多选 props。
   *
   * @returns tableProps 片段
   */
  const tableProps = useMemo(
    () => ({
      size: "small" as const,
      selectedRowKeys: selectedKeys,
      onSelectChange,
    }),
    [onSelectChange, selectedKeys],
  )

  return (
    <BasicDialog
      visible={visible}
      header={roleName ? `分配用户 - ${roleName}` : "分配用户"}
      width={760}
      footer={
        <>
          <Button variant="outline" onClick={() => onClose()}>
            取消
          </Button>
          <Button theme="primary" icon={<SaveIcon />} loading={saving} onClick={() => void handleSave()}>
            保存
          </Button>
        </>
      }
      onClose={() => onClose()}
    >
      <div className="flex flex-col gap-3">
        <SearchBox
          ref={searchRef}
          formConfig={formConfig}
          fieldsPerRow={2}
          onSearch={() => void tableRef.current?.refresh({ resetCurrent: true })}
        />
        <div className="h-105">
          {orgQuery ? <BasicTable<RoleUserRow>
            ref={tableRef}
            rowKey="userId"
            columns={columns}
            request={getUserList}
            searchParams={() => ({
              ...getParams(searchRef.current?.getFieldsValue(true) ?? {}),
              ...(orgQuery ?? {}),
            })}
            tableProps={tableProps}
          /> : null}
        </div>
      </div>
    </BasicDialog>
  )
}
