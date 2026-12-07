/**
 * 简易防抖：仅在等待结束后触发最后一次调用（trailing）。
 *
 * @param fn 待防抖的函数
 * @param wait 静默等待毫秒数，默认 300
 * @returns 防抖包装函数，附带 cancel 取消未执行的调度
 */
export function debounce<Args extends unknown[]>(fn: (...args: Args) => void, wait = 300) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const wrapped = (...args: Args) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = undefined
      fn(...args)
    }, wait)
  }
  wrapped.cancel = () => {
    if (timer) clearTimeout(timer)
    timer = undefined
  }
  return wrapped
}
