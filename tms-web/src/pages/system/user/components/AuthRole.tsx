import { useEffect, useReducer } from "react"
import { Loading, Select } from "tdesign-react"
import { getUserDetail, authUserRole } from "@/api/user"
import { getRoleList } from "@/api/role"
import BasicDialog from "@/components/BasicDialog"
import type { AuthRoleProps, AuthRoleState as AuthRoleStateBase } from "@/interface"
import { showMessage } from "@/utils/methods"

export type { AuthRoleProps } from "@/interface"

type AuthRoleState = AuthRoleStateBase & { submitting: boolean }

const initialState: AuthRoleState = {
  loading: false,
  submitting: false,
  roleOptions: [],
  roleIds: [],
}

/**
 * 授权角色弹窗状态合并 reducer。
 *
 * @param state 当前状态
 * @param patch 待合并字段
 * @returns 新状态
 */
function authRoleReducer(state: AuthRoleState, patch: Partial<AuthRoleState>): AuthRoleState {
  return { ...state, ...patch }
}

/**
 * 为用户分配角色的授权弹窗。
 *
 * @param props 用户 ID、展示名与关闭回调
 * @returns 分配角色弹窗 JSX
 */
export default function AuthRole(props: AuthRoleProps) {
  const { visible, userId, userName, onClose } = props
  const [state, dispatch] = useReducer(authRoleReducer, initialState)
  const { loading, submitting, roleOptions, roleIds } = state

  useEffect(() => {
    if (!visible || !userId) return
    const init = async () => {
      dispatch({ loading: true })
      try {
        const detail = (await getUserDetail({ userId })) || {}
        const companyType = detail.companyType || "platform"
        const roleRes = await getRoleList<{ roleId: string | number; roleName: string; roleKey?: string }>({
          pageNum: 1,
          pageSize: 200,
          status: "0",
          companyType,
          ...(companyType === "customer" || companyType === "carrier" ? { companyId: detail.companyId } : {}),
        })
        const rows = Array.isArray(roleRes?.rows) ? roleRes.rows : []
        dispatch({
          roleOptions: rows.map((item) => ({
            roleId: String(item.roleId),
            roleName: item.roleName,
            roleKey: item.roleKey,
          })),
          roleIds: ((detail as { roleIds?: Array<string | number> })?.roleIds ?? []).map((id) => `${id}`),
        })
      } finally {
        dispatch({ loading: false })
      }
    }
    void init()
  }, [visible, userId])

  /**
   * 提交用户与角色的绑定关系。
   */
  const handleSubmit = async () => {
    if (!userId) return
    dispatch({ submitting: true })
    try {
      await authUserRole({
        userId,
        roleIds: roleIds.map((id) => Number(id)),
      })
      showMessage("授权成功", "success")
      onClose(true)
    } finally {
      dispatch({ submitting: false })
    }
  }

  return (
    <BasicDialog
      visible={visible}
      header={userName ? `分配角色 - ${userName}` : "分配角色"}
      width={520}
      confirmLoading={submitting}
      confirmText="保存"
      onClose={() => onClose()}
      onConfirm={() => void handleSubmit()}
    >
      <Loading loading={loading} showOverlay>
        <Select
          multiple
          filterable
          clearable
          placeholder="请选择角色"
          value={roleIds}
          options={roleOptions.map((item) => ({
            label: item.roleKey ? `${item.roleName}（${item.roleKey}）` : item.roleName,
            value: item.roleId,
          }))}
          scroll={{ type: "virtual" }}
          onChange={(value) =>
            dispatch({
              roleIds: (Array.isArray(value) ? value : []).flatMap((id) => {
                if (typeof id === "string" || typeof id === "number" || typeof id === "bigint") {
                  const text = `${id}`
                  return text ? [text] : []
                }
                return []
              }),
            })
          }
          style={{ width: "100%" }}
        />
        {!loading && roleOptions.length === 0 ? (
          <div className="py-8 text-center text-[var(--td-text-color-placeholder)]">暂无角色数据</div>
        ) : null}
      </Loading>
    </BasicDialog>
  )
}
