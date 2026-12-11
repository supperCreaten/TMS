import { useCallback, useEffect, useRef, useState } from "react"
import { Client, type IMessage, type StompSubscription } from "@stomp/stompjs"
import type { OnlineStats } from "@/api/monitor"
import {
  ACCESS_TOKEN_CHANGED,
  ACCESS_TOKEN_CLEARED,
  getAccessToken,
} from "@/utils/auth/token"

export const EMPTY_ONLINE: OnlineStats = {
  web: 0,
  app: 0,
  total: 0,
  login3d: 0,
  login3dUsers: 0,
  login7d: 0,
  login7dUsers: 0,
  loginPrev7d: 0,
  loginPrev7dUsers: 0,
  loginToday: 0,
  loginTodayUsers: 0,
  loginYesterday: 0,
  fail7d: 0,
  failToday: 0,
  login7dWeb: 0,
  login7dApp: 0,
  uniqueIp7d: 0,
  peakHour: "—",
  peakHourCount: 0,
  hourBuckets: Array.from({ length: 24 }, (_, hour) => ({
    name: `${String(hour).padStart(2, "0")}:00`,
    value: 0,
  })),
  dayBuckets: [],
  failDayBuckets: [],
  webDayBuckets: [],
  appDayBuckets: [],
  clientBuckets: [],
  browserBuckets: [],
  osBuckets: [],
  locationBuckets: [],
  weekdayBuckets: [],
  heatCells: [],
  topUsers: [],
  recentLogins: [],
}

const TOPIC_ONLINE = "/topic/monitor/online"
const APP_REFRESH = "/app/monitor/online/refresh"

function resolveBrokerUrl() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:"
  return `${protocol}//${window.location.host}/api/ws`
}

function normalizeStats(raw: Partial<OnlineStats> | null | undefined): OnlineStats {
  return {
    ...EMPTY_ONLINE,
    ...raw,
    hourBuckets: raw?.hourBuckets?.length ? raw.hourBuckets : EMPTY_ONLINE.hourBuckets,
    dayBuckets: raw?.dayBuckets ?? [],
    failDayBuckets: raw?.failDayBuckets ?? [],
    webDayBuckets: raw?.webDayBuckets ?? [],
    appDayBuckets: raw?.appDayBuckets ?? [],
    clientBuckets: raw?.clientBuckets ?? [],
    browserBuckets: raw?.browserBuckets ?? [],
    osBuckets: raw?.osBuckets ?? [],
    locationBuckets: raw?.locationBuckets ?? [],
    weekdayBuckets: raw?.weekdayBuckets ?? [],
    heatCells: raw?.heatCells ?? [],
    topUsers: raw?.topUsers ?? [],
    recentLogins: raw?.recentLogins ?? [],
  }
}

/**
 * 平台首页：经 STOMP 订阅在线统计推送，并支持主动 refresh。
 */
export function useOnlineStatsSocket(enabled: boolean) {
  const [online, setOnline] = useState<OnlineStats>(EMPTY_ONLINE)
  const [onlineLoading, setOnlineLoading] = useState(false)
  const [updatedAt, setUpdatedAt] = useState<number | null>(null)
  const clientRef = useRef<Client | null>(null)
  const subscriptionRef = useRef<StompSubscription | null>(null)

  const applyMessage = useCallback((message: IMessage) => {
    try {
      const payload = JSON.parse(message.body) as Partial<OnlineStats>
      setOnline(normalizeStats(payload))
      setUpdatedAt(Date.now())
    } catch {
      setOnline(EMPTY_ONLINE)
    } finally {
      setOnlineLoading(false)
    }
  }, [])

  const requestRefresh = useCallback(() => {
    const client = clientRef.current
    if (!client?.connected) return
    setOnlineLoading(true)
    client.publish({ destination: APP_REFRESH })
  }, [])

  useEffect(() => {
    if (!enabled) {
      setOnline(EMPTY_ONLINE)
      setUpdatedAt(Date.now())
      setOnlineLoading(false)
      return
    }

    let disposed = false

    const disconnect = () => {
      subscriptionRef.current?.unsubscribe()
      subscriptionRef.current = null
      const client = clientRef.current
      clientRef.current = null
      if (client) {
        void client.deactivate()
      }
    }

    const connect = () => {
      disconnect()
      const token = getAccessToken()
      if (!token || disposed) return

      setOnlineLoading(true)
      const client = new Client({
        brokerURL: resolveBrokerUrl(),
        connectHeaders: {
          Authorization: `Bearer ${token}`,
        },
        reconnectDelay: 5_000,
        heartbeatIncoming: 10_000,
        heartbeatOutgoing: 10_000,
        onConnect: () => {
          if (disposed) return
          subscriptionRef.current = client.subscribe(TOPIC_ONLINE, applyMessage)
          client.publish({ destination: APP_REFRESH })
        },
        onStompError: () => {
          setOnlineLoading(false)
        },
        onWebSocketClose: () => {
          setOnlineLoading(false)
        },
      })
      clientRef.current = client
      client.activate()
    }

    connect()

    const onTokenChanged = () => connect()
    const onTokenCleared = () => disconnect()
    window.addEventListener(ACCESS_TOKEN_CHANGED, onTokenChanged)
    window.addEventListener(ACCESS_TOKEN_CLEARED, onTokenCleared)

    return () => {
      disposed = true
      window.removeEventListener(ACCESS_TOKEN_CHANGED, onTokenChanged)
      window.removeEventListener(ACCESS_TOKEN_CLEARED, onTokenCleared)
      disconnect()
    }
  }, [enabled, applyMessage])

  return {
    online,
    onlineLoading,
    updatedAt,
    requestRefresh,
  }
}
