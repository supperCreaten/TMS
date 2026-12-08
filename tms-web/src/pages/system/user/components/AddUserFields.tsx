import { useCallback, useEffect, useRef, useState } from "react"
import { Form, Select, type FormInstanceFunctions } from "tdesign-react"
import { getDepts } from "@/api/dept"
import { getPostList } from "@/api/post"
import { getRoleList } from "@/api/role"
import LazyNameTreeSelect from "@/components/LazyNameTreeSelect"
import OrgCompanySelect from "@/components/OrgCompanySelect"
import PaginationSelect from "@/components/PaginationSelect"
import type { DeptTreeNode, OptionItem } from "@/interface"
import { orgScopeQuery } from "@/utils/org"
import { markLazyChildren } from "@/utils/tree/lazy"

const SELECT_SCROLL = { type: "virtual" as const }
const EMPTY_OPTIONS: OptionItem[] = []

function toLazyDeptNodes(list: DeptTreeNode[] = []): DeptTreeNode[] {
  return markLazyChildren(list as unknown as Array<Record<string, unknown>>, { idKey: "deptId" }) as unknown as DeptTreeNode[]
}

async function loadDeptChildren(parentId: string | number, org?: Record<string, unknown>) {
  const data = await getDepts({ lazy: true, parentId, status: "0", ...org })
  return toLazyDeptNodes(Array.isArray(data) ? (data as unknown as DeptTreeNode[]) : [])
}

/**
 * 用户表单所属公司下拉（内部 watch companyType）。
 *
 * @param props.form 用户表单实例
 * @returns OrgCompanySelect
 */
export function UserCompanyField({ form }: { form: FormInstanceFunctions }) {
  const companyType = (Form.useWatch("companyType", form) as string | undefined) ?? "platform"
  const orgType = companyType === "carrier" ? "carrier" : "customer"
  return (
    <OrgCompanySelect
      form={form}
      orgType={orgType}
      placeholder={orgType === "carrier" ? "请选择所属承运商" : "请选择所属客户"}
    />
  )
}

/**
 * 用户表单归属部门树（内部 watch 组织并懒加载）。
 *
 * @param props.form 用户表单实例
 * @param props.isPlatformOperator 是否平台操作员
 * @returns 部门 LazyNameTreeSelect
 */
export function UserDeptField({
  form,
  isPlatformOperator,
  value,
  onChange,
}: {
  form: FormInstanceFunctions
  isPlatformOperator: boolean
  value?: string
  onChange?: (name: string) => void
}) {
  const companyType = (Form.useWatch("companyType", form) as string | undefined) ?? "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
  const orgReady = !showCompany || Boolean(selectedOrgId)
  const scopeQuery = orgScopeQuery(isPlatformOperator, companyType, selectedOrgId)
  const [deptTree, setDeptTree] = useState<DeptTreeNode[]>([])
  const deptLoadedKey = useRef("")

  useEffect(() => {
    setDeptTree([])
    deptLoadedKey.current = ""
  }, [companyType, selectedOrgId])

  return (
    <LazyNameTreeSelect
      key={`${companyType}-${selectedOrgId ?? ""}`}
      value={value}
      onChange={(name) => {
        onChange?.(name)
        form.setFieldsValue({ postId: undefined })
      }}
      onNodeId={(id) => form.setFieldsValue({ deptId: id })}
      data={deptTree as never}
      idKey="deptId"
      nameKey="deptName"
      loadChildren={(id) => loadDeptChildren(id, scopeQuery ?? undefined)}
      disabled={!orgReady}
      placeholder={orgReady ? "请选择归属部门" : "请先选择公司"}
      onPopupVisibleChange={(open) => {
        if (!open || !scopeQuery) return
        const key = JSON.stringify(scopeQuery)
        if (deptLoadedKey.current === key && deptTree.length) return
        void loadDeptChildren(0, scopeQuery).then((list) => {
          deptLoadedKey.current = key
          setDeptTree(list)
        })
      }}
    />
  )
}

/**
 * 用户表单岗位分页下拉（部门变化重置请求）。
 *
 * @param props.form 用户表单实例
 * @param props.isPlatformOperator 是否平台操作员
 * @returns PaginationSelect 岗位选择器
 */
export function UserPostField({
  form,
  isPlatformOperator,
}: {
  form: FormInstanceFunctions
  isPlatformOperator: boolean
}) {
  const companyType = (Form.useWatch("companyType", form) as string | undefined) ?? "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const selectedDeptId = Form.useWatch("deptId", form) as string | undefined
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
  const orgReady = !showCompany || Boolean(selectedOrgId)

  /**
   * 按当前部门分页请求岗位列表。
   *
   * @param params 分页参数
   * @returns 岗位分页结果
   */
  const requestPosts = useCallback(
    (params: Record<string, unknown>) =>
      getPostList<{ postId: string | number; postName?: string }>({
          ...params,
          status: "0",
          deptId: selectedDeptId,
        })
        .then((data) => ({
          ...data,
          rows: (data?.rows ?? []).map((row) => ({
            postId: `${row.postId}`,
            postName: row.postName,
          })),
        })),
    [selectedDeptId],
  )

  return (
    <PaginationSelect
      clearable
      filterable
      lazy
      requestKey={`${selectedDeptId ?? ""}`}
      placeholder={selectedDeptId ? "请选择岗位" : orgReady ? "请先选择归属部门" : "请先选择公司"}
      disabled={!selectedDeptId}
      request={requestPosts}
      labelKey="postName"
      valueKey="postId"
      idKey="postId"
      getTextFieldValue={(value) => {
        form.setFieldsValue({ postId: (value != null && value !== "" && `${value}`) || undefined })
      }}
    />
  )
}

/**
 * 用户表单角色多选（展开时再请求选项）。
 *
 * @param props.form 用户表单实例
 * @param props.isPlatformOperator 是否平台操作员
 * @returns 角色多选 Select
 */
export function UserRoleField({
  form,
  isPlatformOperator,
}: {
  form: FormInstanceFunctions
  isPlatformOperator: boolean
}) {
  const companyType = (Form.useWatch("companyType", form) as string | undefined) ?? "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
  const orgReady = !showCompany || Boolean(selectedOrgId)
  const [roleOptions, setRoleOptions] = useState<OptionItem[]>(EMPTY_OPTIONS)
  const loadedKeyRef = useRef("")

  useEffect(() => {
    loadedKeyRef.current = ""
    setRoleOptions(EMPTY_OPTIONS)
  }, [isPlatformOperator, companyType, selectedOrgId])

  /**
   * 按组织范围加载可选角色列表。
   */
  const loadRoles = useCallback(() => {
    const query = orgScopeQuery(isPlatformOperator, companyType, selectedOrgId)
    if (!query) {
      setRoleOptions(EMPTY_OPTIONS)
      return
    }
    const key = JSON.stringify(query)
    if (loadedKeyRef.current === key) return
    void getRoleList<{ roleId: string | number; roleName: string }>({
        pageNum: 1,
        pageSize: 100,
        status: "0",
        ...query,
      })
      .then((roleRes) => {
        const roles = Array.isArray(roleRes?.rows) ? roleRes.rows : []
        loadedKeyRef.current = key
        setRoleOptions(roles.map((item) => ({ label: item.roleName, value: `${item.roleId}` })))
      })
      .catch(() => {
        setRoleOptions(EMPTY_OPTIONS)
      })
  }, [companyType, isPlatformOperator, selectedOrgId])

  return (
    <Select
      clearable
      filterable
      multiple
      disabled={!orgReady}
      placeholder={orgReady ? "请选择" : "请先选择公司"}
      options={roleOptions}
      scroll={SELECT_SCROLL}
      onPopupVisibleChange={(open) => {
        if (open && orgReady) loadRoles()
      }}
    />
  )
}
