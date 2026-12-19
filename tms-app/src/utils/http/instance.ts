import { API_BASE_URL } from "../../config/env"
import { ApiEnvelope, ApiError } from "../../interface"
import { getAccessToken, notifyUnauthorized } from "../token"
import { showError } from "../toast"
import { createHttp } from "./HttpClient"
import { HttpResponse } from "./types"

export const http = createHttp({
  baseURL: API_BASE_URL,
  timeout: 15000,
  credentials: "include",
  headers: { Accept: "application/json" },
})

http.interceptors.request.use((config) => {
  if (config.auth === false) return config

  const token = getAccessToken()
  if (!token) return config

  return {
    ...config,
    headers: {
      ...config.headers,
      Authorization: `Bearer ${token}`,
    },
  }
})

http.interceptors.response.use(
  (response) => {
    const { status, data, config } = response as HttpResponse<ApiEnvelope<unknown>>

    if (status < 200 || status >= 300) {
      const message = (data as ApiEnvelope<unknown> | null)?.msg ?? `请求失败(${status})`
      if (status === 401) notifyUnauthorized()
      if (!config?.silent) showError(message)
      throw new ApiError(message, status)
    }

    const envelope = data as ApiEnvelope<unknown> | null
    if (envelope == null || envelope?.code == null) return data

    if (envelope?.code !== 200) {
      if (envelope?.code === 401) notifyUnauthorized()
      const message = envelope?.msg ?? "业务处理失败"
      // 业务错误统一在此 toast；silent 场景由调用方自行处理提示
      if (!config?.silent) showError(message)
      throw new ApiError(message, envelope?.code)
    }

    return config?.rawEnvelope ? envelope : envelope?.data
  },
  (error) => {
    // 网络超时等走 reject 链；业务错误已在上方 fulfilled 中 toast 并 throw，不会进入此处
    const message =
      error instanceof ApiError
        ? error.message
        : error instanceof Error
          ? error.message
          : "请求失败"
    showError(message)
    return Promise.reject(error instanceof ApiError ? error : new ApiError(message))
  },
)
