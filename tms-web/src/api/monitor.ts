import request from "@/utils/service"

export type OnlineNameValue = {
  name: string
  value: number
}

export type OnlineHeatCell = {
  day: string
  hour: number
  value: number
}

export type OnlineRecentLogin = {
  userName: string
  clientType: string
  ipaddr: string
  loginTime: string
}

export type OnlineStats = {
  web: number
  app: number
  total: number
  login3d: number
  login3dUsers: number
  login7d: number
  login7dUsers: number
  loginPrev7d: number
  loginPrev7dUsers: number
  loginToday: number
  loginTodayUsers: number
  loginYesterday: number
  fail7d: number
  failToday: number
  login7dWeb: number
  login7dApp: number
  uniqueIp7d: number
  peakHour: string
  peakHourCount: number
  hourBuckets: OnlineNameValue[]
  dayBuckets: OnlineNameValue[]
  failDayBuckets: OnlineNameValue[]
  webDayBuckets: OnlineNameValue[]
  appDayBuckets: OnlineNameValue[]
  clientBuckets: OnlineNameValue[]
  browserBuckets: OnlineNameValue[]
  osBuckets: OnlineNameValue[]
  locationBuckets: OnlineNameValue[]
  weekdayBuckets: OnlineNameValue[]
  heatCells: OnlineHeatCell[]
  topUsers: OnlineNameValue[]
  recentLogins: OnlineRecentLogin[]
}

/** 平台：在线会话 + 登录活跃统计 */
export const getOnlineStats = () => request.get<OnlineStats>("/api/monitor/online/stats")
