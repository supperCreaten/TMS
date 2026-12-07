import type { AxiosRequestConfig } from "axios"
import type { CustomerDetail, ImportCommitResult, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { CustomerDetail }

/** 客户管理 API */
export default {
  /** 客户分页列表 */
  customerPageQuery: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/customer/pageQuery", data),
  /** 全量客户列表（无分页） */
  customerAllQuery: <
    T extends { customerId: string; customerName: string } = {
      customerId: string
      customerName: string
    },
  >() => request.post<T[]>("/api/customer/allQuery", {}),
  /** 新增客户 */
  insertCustomer: (data: Record<string, unknown>) => request.post<void>("/api/customer/insert", data),
  /** 修改客户 */
  updateCustomer: (data: Record<string, unknown>) => request.post<void>("/api/customer/update", data),
  /** 客户详情 */
  getCustomerDetail: (id: string | number) =>
    request.post<CustomerDetail>(`/api/customer/queryById/${id}`),
  /** 删除客户 */
  deleteCustomer: (data: Array<string | number>) => request.post<void>("/api/customer/delete", data),
  /** 导入客户 */
  importCustomer: (data: FormData, config?: AxiosRequestConfig) =>
    request.post<ImportCommitResult>("/api/customer/import", data, {
      headers: { "Content-Type": "multipart/form-data" },
      ...config,
    }),
  /** 下载客户导入模板 */
  downloadCustomerImportTemplate: () =>
    request.post<Blob>("/api/customer/importTemplate", {}, { responseType: "blob" }),
  /** 导出客户 */
  exportCustomer: (data: Record<string, unknown>) =>
    request.post<Blob>("/api/customer/export", data, { responseType: "blob" }),
}
