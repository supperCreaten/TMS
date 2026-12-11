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
      if (status === 500) showError(message)
      throw new ApiError(message, status)
    }

    const envelope = data as ApiEnvelope<unknown> | null
    if (envelope == null || envelope.code == null) return data

    if (envelope.code !== 200) {
      if (envelope.code === 401) notifyUnauthorized()
      const message = envelope.msg || "业务处理失败"
      if (envelope.code === 500) showError(message)
      throw new ApiError(message, envelope.code)
    }

    return config.rawEnvelope ? envelope : envelope.data
  },
  (error) => {
    if (error instanceof ApiError) return Promise.reject(error)
    if (error instanceof Error) return Promise.reject(new ApiError(error.message))
    return Promise.reject(new ApiError("请求失败"))
  },
)
