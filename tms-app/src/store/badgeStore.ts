import { create } from "zustand"
import { getMyUnreadCount } from "../api/message"
import { queryMyWaybills } from "../api/waybill"
import { WAYBILL_ACTIVE_STATUSES } from "../interface"

type BadgeState = {
  /** 进行中运单数：待派车 / 待发车 / 运输中 / 异常 */
  activeWaybillCount: number
  /** 当前用户未读消息数 */
  unreadMessageCount: number
  refreshWaybillCount: () => Promise<void>
  refreshMessageCount: () => Promise<void>
  refreshAll: () => Promise<void>
  reset: () => void
}

/**
 * 底部 Tab 角标数量。
 * 刷新失败时保留上次数值，避免角标闪动或弹出错误打扰用户。
 */
export const useBadgeStore = create<BadgeState>((set) => ({
  activeWaybillCount: 0,
  unreadMessageCount: 0,

  refreshWaybillCount: async () => {
    try {
      const result = await queryMyWaybills(
        {
          pageNum: 1,
          pageSize: 1,
          waybillStatuses: WAYBILL_ACTIVE_STATUSES,
        },
        { silent: true, showLoading: false },
      )
      set({ activeWaybillCount: result?.total ?? 0 })
    } catch {
      // 保留上次数值；静默失败不弹 Toast
    }
  },

  refreshMessageCount: async () => {
    try {
      const count = await getMyUnreadCount({ silent: true, showLoading: false })
      set({ unreadMessageCount: Number(count ?? 0) || 0 })
    } catch {
      // 保留上次数值；静默失败不弹 Toast
    }
  },

  refreshAll: async () => {
    await Promise.all([
      useBadgeStore.getState().refreshWaybillCount(),
      useBadgeStore.getState().refreshMessageCount(),
    ])
  },

  reset: () => set({ activeWaybillCount: 0, unreadMessageCount: 0 }),
}))
