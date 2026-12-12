import { create } from "zustand"

type LoadingState = {
  pending: number
  visible: boolean
  begin: () => void
  end: () => void
  reset: () => void
}

let hideTimer: ReturnType<typeof setTimeout> | null = null

export const useLoadingStore = create<LoadingState>((set, get) => ({
  pending: 0,
  visible: false,
  begin: () => {
    if (hideTimer) {
      clearTimeout(hideTimer)
      hideTimer = null
    }
    const pending = get().pending + 1
    set({ pending, visible: true })
  },
  end: () => {
    const pending = Math.max(0, get().pending - 1)
    if (pending === 0) {
      // 短延迟避免连续请求闪烁
      hideTimer = setTimeout(() => {
        if (get().pending === 0) {
          set({ visible: false })
        }
        hideTimer = null
      }, 120)
    }
    set({ pending })
  },
  reset: () => {
    if (hideTimer) {
      clearTimeout(hideTimer)
      hideTimer = null
    }
    set({ pending: 0, visible: false })
  },
}))
