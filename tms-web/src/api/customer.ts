import type { AxiosRequestConfig } from "axios"
import type { CustomerDetail, ImportCommitResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { CustomerDetail }

/** 客户分页列表 */
export const customerPageQuery = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/customer/pageQuery", data)

/** 全量客户列表（无分页） */
export const customerAllQuery = <
  T extends { customerId: string; customerName: string } = {
    customerId: string
    customerName: string
  },
>() => request.post<T[]>("/api/customer/allQuery", {})

/** 新增客户 */
export const insertCustomer = (data: Record<string, unknown>) => request.post<void>("/api/customer/insert", data)

/** 修改客户 */
export const updateCustomer = (data: Record<string, unknown>) => request.post<void>("/api/customer/update", data)

/** 客户详情 */
export const getCustomerDetail = (id: string | number) =>
  request.post<CustomerDetail>(`/api/customer/queryById/${id}`)

/** 删除客户 */
export const deleteCustomer = (data: Array<string | number>) => request.post<void>("/api/customer/delete", data)

/** 导入客户 */
export const importCustomer = (data: FormData, config?: AxiosRequestConfig) =>
  request.post<ImportCommitResult>("/api/customer/import", data, {
    headers: { "Content-Type": "multipart/form-data" },
    ...config,
  })

/** 下载客户导入模板 */
export const downloadCustomerImportTemplate = () =>
  request.post<Blob>("/api/customer/importTemplate", {}, { responseType: "blob" })

/** 导出客户 */
export const exportCustomer = (data: Record<string, unknown>) =>
  request.post<Blob>("/api/customer/export", data, { responseType: "blob" })
