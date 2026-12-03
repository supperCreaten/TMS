import { useCallback, useEffect, useRef, useState } from "react"
import { Form, Select, type FormInstanceFunctions } from "tdesign-react"
import api from "@/api"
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
  const data = await api.getDepts({ lazy: true, parentId, status: "0", ...org })
  return toLazyDeptNodes(Array.isArray(data) ? (data as unknown as DeptTreeNode[]) : [])
}

type CompanySeed = { id?: string; name?: string; companyType?: string }

/** 公司下拉：内部 watch companyType，避免整表重建 */
export function UserCompanyField({
  form,
  companySeed,
}: {
  form: FormInstanceFunctions
  companySeed?: CompanySeed
}) {
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const orgType = companyType === "carrier" ? "carrier" : "customer"
  return (
    <OrgCompanySelect
      form={form}
      orgType={orgType}
      seedLabel={companySeed?.companyType === companyType ? companySeed?.name : undefined}
      placeholder={orgType === "carrier" ? "请选择所属承运商" : "请选择所属客户"}
    />
  )
}

/** 部门树：内部 watch 组织范围并自管树数据 */
export function UserDeptField({
  form,
  isPlatformOperator,
}: {
  form: FormInstanceFunctions
  isPlatformOperator: boolean
}) {
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const selectedDeptId = Form.useWatch("deptId", form) as string | undefined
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
      nodeId={selectedDeptId}
      onNodeId={(id) => form.setFieldsValue({ deptId: id, postId: undefined })}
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

/** 岗位分页下拉：不 remount；部门变化用 requestKey 重置；展开再请求 */
export function UserPostField({
  form,
  isPlatformOperator,
}: {
  form: FormInstanceFunctions
  isPlatformOperator: boolean
}) {
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const selectedDeptId = Form.useWatch("deptId", form) as string | undefined
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
  const orgReady = !showCompany || Boolean(selectedOrgId)

  const requestPosts = useCallback(
    (params: Record<string, unknown>) =>
      api
        .getPostList<{ postId: string | number; postName?: string }>({
          ...params,
          status: "0",
          deptId: selectedDeptId,
        })
        .then((data) => ({
          ...data,
          rows: (data?.rows ?? []).map((row) => ({
            postId: String(row.postId),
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
      requestKey={String(selectedDeptId ?? "")}
      placeholder={selectedDeptId ? "请选择岗位" : orgReady ? "请先选择归属部门" : "请先选择公司"}
      disabled={!selectedDeptId}
      request={requestPosts}
      labelKey="postName"
      valueKey="postId"
      idKey="postId"
      getTextFieldValue={(value) => {
        form.setFieldsValue({ postId: value != null && value !== "" ? String(value) : undefined })
      }}
    />
  )
}

/** 角色多选：展开下拉再拉选项，避免表单打开即请求 */
export function UserRoleField({
  form,
  isPlatformOperator,
}: {
  form: FormInstanceFunctions
  isPlatformOperator: boolean
}) {
  const companyType = (Form.useWatch("companyType", form) as string) || "platform"
  const selectedOrgId = Form.useWatch("companyId", form) as string | undefined
  const showCompany = isPlatformOperator && (companyType === "customer" || companyType === "carrier")
  const orgReady = !showCompany || Boolean(selectedOrgId)
  const [roleOptions, setRoleOptions] = useState<OptionItem[]>(EMPTY_OPTIONS)
  const loadedKeyRef = useRef("")

  useEffect(() => {
    loadedKeyRef.current = ""
    setRoleOptions(EMPTY_OPTIONS)
  }, [isPlatformOperator, companyType, selectedOrgId])

  const loadRoles = useCallback(() => {
    const query = orgScopeQuery(isPlatformOperator, companyType, selectedOrgId)
    if (!query) {
      setRoleOptions(EMPTY_OPTIONS)
      return
    }
    const key = JSON.stringify(query)
    if (loadedKeyRef.current === key) return
    void api
      .getRoleList<{ roleId: string | number; roleName: string }>({
        pageNum: 1,
        pageSize: 100,
        status: "0",
        ...query,
      })
      .then((roleRes) => {
        const roles = Array.isArray(roleRes?.rows) ? roleRes.rows : []
        loadedKeyRef.current = key
        setRoleOptions(roles.map((item) => ({ label: item.roleName, value: String(item.roleId) })))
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
