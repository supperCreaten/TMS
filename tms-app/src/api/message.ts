import { MessageDetail, MessageItem } from "../interface"
import { http } from "../utils/http"
import type { HttpRequestOptions } from "../utils/http"

export type MessagePageResult = {
  rows: MessageItem[]
  total?: number
}

export type MyMessageQuery = {
  pageNum: number
  pageSize: number
  readFlag?: string
  msgType?: string
  keyword?: string
}

/** 司机端：我的消息分页 */
export async function queryMyMessages(data: MyMessageQuery | Record<string, unknown>) {
  return http.post<MessagePageResult>("/message/myPageQuery", data, {
    auth: true,
    showLoading: false,
  })
}

/** 司机端：消息详情（打开后服务端自动已读） */
export async function getMyMessageDetail(id: string | number) {
  return http.post<MessageDetail>(`/message/myQueryById/${id}`, {}, {
    auth: true,
    showLoading: false,
  })
}

/** 全部已读 */
export async function readAllMyMessages() {
  return http.post("/message/readAll", undefined, { auth: true, showLoading: true })
}

/** 司机端：未读消息数量（用于消息 Tab 角标） */
export async function getMyUnreadCount(options?: HttpRequestOptions) {
  return http.get<number>("/message/unreadCount", {
    auth: true,
    showLoading: false,
    ...options,
  })
}
