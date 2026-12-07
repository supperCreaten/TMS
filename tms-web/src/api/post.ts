import type { PostDetail, TablePageResult } from "@/interface"
import type { TableRowData } from "tdesign-react"
import request from "@/utils/service"

export type { PostDetail } from "@/interface"

/** 岗位分页列表 */
export const getPostList = <T extends TableRowData>(data: Record<string, unknown>) =>
  request.post<TablePageResult<T>>("/api/post/pageQuery", data)

/** 岗位详情 */
export const getPostDetail = (params: { postId: number | string }) =>
  request.get<PostDetail>("/api/post/detail", { params })

/** 新增岗位 */
export const insertPost = (data: Record<string, unknown>) => request.post<void>("/api/post/insert", data)

/** 修改岗位 */
export const updatePost = (data: Record<string, unknown>) => request.post<void>("/api/post/update", data)

/** 删除岗位 */
export const deletePost = (params: { postId: number | string }) =>
  request.get<void>("/api/post/delete", { params })
