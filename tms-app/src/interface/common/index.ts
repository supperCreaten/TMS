export type ApiEnvelope<T = unknown> = {
  code: number
  success?: boolean
  msg?: string
  msgId?: string
  data: T
}

export class ApiError extends Error {
  code: number

  constructor(message: string, code = -1) {
    super(message)
    this.name = "ApiError"
    this.code = code
  }
}
export interface ResponseResult<T = unknown> {
  code: number
  success?: boolean
  msg?: string
  msgId?: string
  data: {
    rows: T
  }
}
