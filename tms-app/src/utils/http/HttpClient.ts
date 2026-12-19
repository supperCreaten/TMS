import { ApiError } from "../../interface"
import { useLoadingStore } from "../../store/loadingStore"
import {
  HttpClientOptions,
  HttpMethod,
  HttpRequestConfig,
  HttpRequestOptions,
  HttpResponse,
} from "./types"

type Fulfilled<T> = (value: T) => unknown | Promise<unknown>
type Rejected = (error: unknown) => unknown | Promise<unknown>

class InterceptorManager<T> {
  private handlers: Array<{ fulfilled?: Fulfilled<T>; rejected?: Rejected }> = []

  use(fulfilled?: Fulfilled<T>, rejected?: Rejected) {
    this.handlers.push({ fulfilled, rejected })
  }

  dispatch(initial: T | PromiseLike<T>) {
    return this.handlers.reduce<Promise<unknown>>(
      (chain, { fulfilled, rejected }) =>
        chain.then(
          fulfilled as ((value: unknown) => unknown) | undefined,
          rejected,
        ),
      Promise.resolve(initial),
    )
  }
}

function buildUrl(baseURL: string | undefined, url: string, params?: HttpRequestConfig["params"]) {
  const full =
    url.startsWith("http://") || url.startsWith("https://")
      ? url
      : `${(baseURL ?? "").replace(/\/$/, "")}${url.startsWith("/") ? "" : "/"}${url}`

  if (!params) return full

  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value != null) search.append(key, value)
  }
  const qs = search.toString()
  return qs ? `${full}${full.includes("?") ? "&" : "?"}${qs}` : full
}

function buildBody(data: unknown, headers: Record<string, string>) {
  if (data instanceof FormData) {
    delete headers["Content-Type"]
    delete headers["content-type"]
    return data
  }
  headers["Content-Type"] = headers?.["Content-Type"] ?? "application/json"
  return JSON.stringify(data)
}

async function parseBody(response: Response) {
  const text = await response.text()
  if (!text) return null
  try {
    return JSON.parse(text) as unknown
  } catch {
    return null
  }
}

export class HttpClient {
  defaults: Required<Pick<HttpClientOptions, "timeout" | "credentials">> & HttpClientOptions

  interceptors = {
    request: new InterceptorManager<HttpRequestConfig>(),
    response: new InterceptorManager<HttpResponse>(),
  }

  constructor(options: HttpClientOptions = {}) {
    this.defaults = {
      baseURL: options.baseURL,
      timeout: options.timeout ?? 15000,
      headers: options.headers ?? { Accept: "application/json" },
      credentials: options.credentials ?? "include",
    }
  }

  async request<T = unknown>(config: HttpRequestConfig): Promise<T> {
    const merged: HttpRequestConfig = {
      method: "GET",
      auth: true,
      showLoading: true,
      timeout: this.defaults.timeout,
      credentials: this.defaults.credentials,
      ...config,
      baseURL: config.baseURL ?? this.defaults.baseURL,
      headers: { ...this.defaults.headers, ...config.headers },
    }

    const finalConfig = (await this.interceptors.request.dispatch(merged)) as HttpRequestConfig
    const showLoading = finalConfig.showLoading !== false
    if (showLoading) {
      useLoadingStore.getState().begin()
    }

    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), finalConfig.timeout ?? this.defaults.timeout)

    let httpResponse: HttpResponse
    try {
      const headers = { ...(finalConfig?.headers ?? {}) }
      const body =
        finalConfig.data !== undefined && finalConfig.method !== "GET"
          ? buildBody(finalConfig.data, headers)
          : undefined

      const response = await fetch(buildUrl(finalConfig.baseURL, finalConfig.url, finalConfig.params), {
        method: finalConfig.method,
        headers,
        body,
        credentials: finalConfig.credentials,
        signal: controller.signal,
      })

      httpResponse = {
        data: await parseBody(response),
        status: response.status,
        statusText: response.statusText,
        headers: response.headers,
        config: finalConfig,
      }
    } catch (error) {
      const aborted =
        error instanceof Error &&
        (error.name === "AbortError" || error.message.includes("aborted"))
      try {
        return (await this.interceptors.response.dispatch(
          Promise.reject(
            new ApiError(aborted ? "请求超时，请稍后重试" : "网络异常，请检查后端是否启动及 API 地址配置"),
          ),
        )) as T
      } finally {
        if (showLoading) {
          useLoadingStore.getState().end()
        }
      }
    } finally {
      clearTimeout(timer)
    }

    try {
      return (await this.interceptors.response.dispatch(httpResponse)) as T
    } finally {
      if (showLoading) {
        useLoadingStore.getState().end()
      }
    }
  }

  private send<T>(method: HttpMethod, url: string, data?: unknown, config?: HttpRequestOptions) {
    return this.request<T>({ ...config, url, method, data })
  }

  get<T = unknown>(url: string, config?: HttpRequestOptions) {
    return this.send<T>("GET", url, undefined, config)
  }

  delete<T = unknown>(url: string, config?: HttpRequestOptions) {
    return this.send<T>("DELETE", url, undefined, config)
  }

  post<T = unknown>(url: string, data?: unknown, config?: HttpRequestOptions) {
    return this.send<T>("POST", url, data, config)
  }

  put<T = unknown>(url: string, data?: unknown, config?: HttpRequestOptions) {
    return this.send<T>("PUT", url, data, config)
  }

  patch<T = unknown>(url: string, data?: unknown, config?: HttpRequestOptions) {
    return this.send<T>("PATCH", url, data, config)
  }
}

export function createHttp(options?: HttpClientOptions) {
  return new HttpClient(options)
}
