export type HttpMethod = "GET" | "POST" | "PUT" | "DELETE" | "PATCH"

export type HttpRequestConfig = {
  url: string
  method?: HttpMethod
  baseURL?: string
  headers?: Record<string, string>
  params?: Record<string, string | undefined | null>
  data?: unknown
  /** 是否自动带 Authorization，默认 true */
  auth?: boolean
  timeout?: number
  credentials?: RequestCredentials
  /** 为 true 时返回完整业务信封，默认只返回 data */
  rawEnvelope?: boolean
}

/** get/delete/post/put/patch 共用配置 */
export type HttpRequestOptions = Omit<HttpRequestConfig, "url" | "method" | "data">

export type HttpResponse<T = unknown> = {
  data: T
  status: number
  statusText: string
  headers: Headers
  config: HttpRequestConfig
}

export type HttpClientOptions = {
  baseURL?: string
  timeout?: number
  headers?: Record<string, string>
  credentials?: RequestCredentials
}
