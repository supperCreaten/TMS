import type { RetryAsyncOptions } from "@/interface"

export type { RetryAsyncOptions } from "@/interface"

/**
 * 对异步操作按次数重试；全部失败后抛出最后一次错误。
 *
 * @param fn 返回 Promise 的异步函数
 * @param options 最大尝试次数、重试间隔及 onRetry 回调
 * @returns 首次成功时 fn 的解析值
 */
export async function retryAsync<T>(fn: () => Promise<T>, options: RetryAsyncOptions): Promise<T> {
  const maxAttempts = Math.max(1, options.maxAttempts);
  const delayMs = options.delayMs ?? 0;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt >= maxAttempts) {
        break;
      }
      options.onRetry?.({ attempt, maxAttempts, error });
      if (delayMs > 0) {
        await new Promise<void>((resolve) => setTimeout(resolve, delayMs));
      }
    }
  }

  throw lastError;
}
