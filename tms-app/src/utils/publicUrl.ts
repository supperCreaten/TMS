import { API_BASE_URL } from "../config/env"

/**
 * 将后端下发的相对路径转为可展示的绝对 URL。
 * 库中常存 `/profile/...`，实际访问需 `/api/profile/...`。
 */
export function resolvePublicUrl(path?: string | null): string | undefined {
  const s = path?.trim() ?? ""
  if (!s) return undefined
  if (/^https?:\/\//i.test(s) || s.startsWith("data:")) return s

  const p = s.startsWith("/") ? s : `/${s}`
  const resourcePath = p === "/profile" || p.startsWith("/profile/") ? `/api${p}` : p
  const base = API_BASE_URL.replace(/\/$/, "")

  if (base.endsWith("/api") || /\/api$/i.test(base)) {
    const stripped = resourcePath.startsWith("/api/") ? resourcePath.slice(4) : resourcePath
    return `${base}${stripped}`
  }
  return `${base}${resourcePath}`
}
