export type MessageItem = {
  messageId: number | string
  id?: string
  title: string
  content: string
  msgType?: string
  readFlag?: string
  unread?: boolean
  createTime?: string
  /** 列表展示用相对时间文案，前端可自行格式化 createTime */
  time?: string
  bizType?: string
  bizId?: string
}

export type MessageDetail = MessageItem & {
  userId?: number | string
  readTime?: string
}
