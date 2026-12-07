import type { PostDetail, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { PostDetail } from "@/interface"

/** 岗位管理 API */
export default {
  /** 岗位分页列表 */
  getPostList: <T extends TableRowData>(data: Record<string, unknown>) =>
    request.post<TablePageResult<T>>("/api/post/pageQuery", data),
  /** 岗位详情 */
  getPostDetail: (params: { postId: number | string }) =>
    request.get<PostDetail>("/api/post/detail", { params }),
  /** 新增岗位 */
  insertPost: (data: Record<string, unknown>) => request.post<void>("/api/post/insert", data),
  /** 修改岗位 */
  updatePost: (data: Record<string, unknown>) => request.post<void>("/api/post/update", data),
  /** 删除岗位 */
  deletePost: (params: { postId: number | string }) =>
    request.get<void>("/api/post/delete", { params }),
}
