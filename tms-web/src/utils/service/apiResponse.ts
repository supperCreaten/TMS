import type { ApiEnvelope } from "@/interface"

export type { ApiEnvelope } from "@/interface"

/**
 * 解包接口响应体的 data 字段；无 data 时返回 res 本身。
 *
 * @param res 原始响应或已解包对象
 * @returns data 字段或整体断言为 T
 */
export function unwrapData<T>(res?: unknown): T {
  return ((res as ApiEnvelope<T>)?.data ?? res) as T
}

/**
 * 解包 data 后，若为 null/undefined 则使用 fallback。
 *
 * @param res 原始响应
 * @param fallback 空值时的默认值
 * @returns 解包结果或 fallback
 */
export function unwrapDataWith<T>(res: unknown, fallback: T): T {
  const raw = unwrapData<T | null | undefined>(res)
  return raw ?? fallback
}

/**
 * 解包为普通对象，缺省为空对象。
 *
 * @param res 原始响应
 * @returns 键值对对象，永不为 null
 */
export function unwrapRecord(res?: unknown): Record<string, unknown> {
  return unwrapData<Record<string, unknown>>(res) ?? {}
}

/**
 * 解包为数组，缺省为空数组。
 *
 * @param res 原始响应
 * @returns 元素数组，永不为 null
 */
export function unwrapArray<T = unknown>(res?: unknown): T[] {
  return unwrapData<T[]>(res) ?? []
}