import { useCallback, useState } from "react"
import { getMyDriverProfile } from "../api/driver"
import { grabHallOrder, HallCargoItem } from "../api/hall"
import { showError, showInfo, showSuccess } from "../utils/toast"

/** 货源大厅抢单（含资质校验） */
export function useHallGrab(options: {
  onNeedCert: () => void
  onSuccess: (orderId: string) => void
  onFailRefresh?: () => void
}) {
  const { onNeedCert, onSuccess, onFailRefresh } = options
  const [grabbingId, setGrabbingId] = useState<string | null>(null)

  const onGrab = useCallback(
    async (item: HallCargoItem) => {
      const id = `${item?.orderId ?? ""}`
      if (grabbingId) return
      setGrabbingId(id)
      try {
        const profile = await getMyDriverProfile()
        if (profile?.certStatus !== "approved") {
          showInfo(
            profile?.certStatus === "pending"
              ? "认证审核中，通过后方可抢单"
              : profile?.certStatus === "rejected"
                ? "认证已驳回，请先修改后重新提交"
                : "请先完成资质认证",
          )
          onNeedCert?.()
          return
        }
        await grabHallOrder(item?.orderId)
        showSuccess("抢单成功")
        onSuccess?.(id)
      } catch (err) {
        const message = err instanceof Error ? (err?.message ?? "抢单失败") : "抢单失败"
        showError(message)
        if (message?.includes?.("资质认证")) {
          onNeedCert?.()
        }
        onFailRefresh?.()
      } finally {
        setGrabbingId(null)
      }
    },
    [grabbingId, onFailRefresh, onNeedCert, onSuccess],
  )

  return { grabbingId, onGrab }
}
