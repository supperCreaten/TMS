import { memo, useMemo, type ReactNode } from "react"
import { useNavigate } from "react-router-dom"
import type { OnlineStats } from "@/api/monitor"
import {
  DonutChart,
  DualTrendChart,
  EnvDistBarChart,
  LoginHeatmap,
  PeakBarChart,
  RankBars,
  StackedClientChart,
  WeekdayRadarChart,
} from "./charts"
import { formatCount } from "./helpers"

function PanelHead({
  title,
  extra,
  linkText,
  onLink,
}: {
  title: string
  extra?: ReactNode
  linkText?: string
  onLink?: () => void
}) {
  return (
    <header className="wb-panel__head">
      <div className="wb-panel__title">
        <span className="wb-panel__bar" aria-hidden />
        <h2>{title}</h2>
      </div>
      <div className="wb-panel__extra">
        {extra}
        {linkText && onLink ? (
          <button type="button" className="wb-link" onClick={onLink}>
            {linkText}
          </button>
        ) : null}
      </div>
    </header>
  )
}

function formatWow(curr: number, prev: number) {
  if (prev <= 0) return curr > 0 ? "+100%" : "0%"
  const pct = Math.round(((curr - prev) / prev) * 1000) / 10
  return `${pct > 0 ? "+" : ""}${pct}%`
}

function deltaTone(curr: number, prev: number) {
  if (curr === prev) return "flat"
  return curr > prev ? "up" : "down"
}

export const OnlineStatsPanel = memo(function OnlineStatsPanel({
  stats,
  loading,
}: {
  stats: OnlineStats
  loading?: boolean
}) {
  const navigate = useNavigate()
  const {
    web,
    app,
    total,
    login3d = 0,
    login3dUsers = 0,
    login7d = 0,
    login7dUsers = 0,
    loginPrev7d = 0,
    loginPrev7dUsers = 0,
    loginToday = 0,
    loginTodayUsers = 0,
    loginYesterday = 0,
    fail7d = 0,
    failToday = 0,
    login7dWeb = 0,
    login7dApp = 0,
    uniqueIp7d = 0,
    peakHour = "—",
    peakHourCount = 0,
    hourBuckets = [],
    dayBuckets = [],
    failDayBuckets = [],
    webDayBuckets = [],
    appDayBuckets = [],
    clientBuckets = [],
    browserBuckets = [],
    osBuckets = [],
    locationBuckets = [],
    weekdayBuckets = [],
    heatCells = [],
    topUsers = [],
    recentLogins = [],
  } = stats

  const todayDelta = loginToday - loginYesterday
  const failRate = login7d + fail7d > 0 ? Math.round((fail7d / (login7d + fail7d)) * 1000) / 10 : 0
  const avgPerUser = login7dUsers > 0 ? Math.round((login7d / login7dUsers) * 10) / 10 : 0
  const wowLogin = formatWow(login7d, loginPrev7d)
  const wowUsers = formatWow(login7dUsers, loginPrev7dUsers)
  const wowTone = deltaTone(login7d, loginPrev7d)

  const onlineDonut = useMemo(
    () => [
      { name: "WEB", value: web, color: "#3b82f6" },
      { name: "APP", value: app, color: "#10b981" },
    ],
    [web, app],
  )

  const clientDonut = useMemo(() => {
    if (clientBuckets.length) {
      return clientBuckets.map((item) => ({
        name: (item.name || "其他").toUpperCase(),
        value: item.value,
        color: /app/i.test(item.name) ? "#10b981" : "#3b82f6",
      }))
    }
    return [
      { name: "WEB", value: login7dWeb, color: "#3b82f6" },
      { name: "APP", value: login7dApp, color: "#10b981" },
    ]
  }, [clientBuckets, login7dApp, login7dWeb])

  const resultDonut = useMemo(
    () => [
      { name: "成功", value: login7d, color: "#22c55e" },
      { name: "失败", value: fail7d, color: "#f43f5e" },
    ],
    [fail7d, login7d],
  )

  const heatDays = useMemo(() => dayBuckets.map((item) => item.name), [dayBuckets])
  const dayMax = useMemo(() => dayBuckets.reduce((max, item) => Math.max(max, item.value), 0), [dayBuckets])
  const weekdayPeak = useMemo(() => {
    if (!weekdayBuckets.length) return "—"
    return weekdayBuckets.reduce((best, item) => (item.value > best.value ? item : best), weekdayBuckets[0]).name
  }, [weekdayBuckets])

  return (
    <article className="wb-panel wb-online">
      <PanelHead
        title="在线与登录活跃"
        extra={loading ? <span>刷新中…</span> : <span>实时会话 · 多维登录分析看板</span>}
        linkText="登录日志"
        onLink={() => navigate("/system/log/login")}
      />

      <div className="wb-online__grid wb-online__grid--rich">
        <div className="wb-online__card wb-online__card--web">
          <em>WEB 在线</em>
          <strong>{formatCount(web)}</strong>
        </div>
        <div className="wb-online__card wb-online__card--app">
          <em>APP 在线</em>
          <strong>{formatCount(app)}</strong>
        </div>
        <div className="wb-online__card wb-online__card--total">
          <em>合计在线</em>
          <strong>{formatCount(total)}</strong>
        </div>
        <div className="wb-online__card wb-online__card--today">
          <em>今日登录</em>
          <strong>{formatCount(loginToday)}</strong>
          <span>
            {formatCount(loginTodayUsers)} 账号 · 较昨日 {todayDelta > 0 ? "+" : ""}
            {formatCount(todayDelta)}
          </span>
        </div>
        <div className="wb-online__card wb-online__card--d3">
          <em>近 3 天登录</em>
          <strong>{formatCount(login3d)}</strong>
          <span>{formatCount(login3dUsers)} 个账号</span>
        </div>
        <div className="wb-online__card wb-online__card--d7">
          <em>近 7 天登录</em>
          <strong>{formatCount(login7d)}</strong>
          <span>
            {formatCount(login7dUsers)} 账号 · 人均 {avgPerUser}
          </span>
        </div>
        <div className="wb-online__card wb-online__card--fail">
          <em>近 7 天失败</em>
          <strong>{formatCount(fail7d)}</strong>
          <span>
            失败率 {failRate}% · 今日 {formatCount(failToday)}
          </span>
        </div>
        <div className="wb-online__card wb-online__card--peak">
          <em>高峰时段</em>
          <strong>{peakHour}</strong>
          <span>{formatCount(peakHourCount)} 次登录</span>
        </div>
      </div>

      <div className="wb-online__insights">
        <div className={`wb-online__insight-chip wb-online__insight-chip--${wowTone}`}>
          <em>登录量环比</em>
          <strong>{wowLogin}</strong>
          <span>
            近 7 日 {formatCount(login7d)} / 前 7 日 {formatCount(loginPrev7d)}
          </span>
        </div>
        <div className={`wb-online__insight-chip wb-online__insight-chip--${deltaTone(login7dUsers, loginPrev7dUsers)}`}>
          <em>活跃账号环比</em>
          <strong>{wowUsers}</strong>
          <span>
            近 7 日 {formatCount(login7dUsers)} / 前 7 日 {formatCount(loginPrev7dUsers)}
          </span>
        </div>
        <div className="wb-online__insight-chip">
          <em>去重 IP</em>
          <strong>{formatCount(uniqueIp7d)}</strong>
          <span>近 7 日成功登录来源</span>
        </div>
        <div className="wb-online__insight-chip">
          <em>活跃星期</em>
          <strong>{weekdayPeak}</strong>
          <span>近 7 日登录最多的一天</span>
        </div>
        <div className="wb-online__insight-chip">
          <em>峰值日登录</em>
          <strong>{formatCount(dayMax)}</strong>
          <span>近 7 日单日最高成功登录</span>
        </div>
        <div className="wb-online__insight-chip">
          <em>WEB / APP</em>
          <strong>
            {formatCount(login7dWeb)} / {formatCount(login7dApp)}
          </strong>
          <span>近 7 日端类型登录次数</span>
        </div>
      </div>

      <div className="wb-online__insight">
        <div className="wb-online__chart wb-online__chart--trend">
          <div className="wb-online__chart-head">
            <div>
              <div className="wb-online__chart-title">近 7 日成功 / 失败趋势</div>
              <p className="wb-online__chart-desc">双线对比登录质量，虚线为成功日均</p>
            </div>
          </div>
          <DualTrendChart success={dayBuckets} fail={failDayBuckets} height={248} />
        </div>

        <div className="wb-online__donuts">
          <div className="wb-online__chart wb-online__chart--donut">
            <div className="wb-online__chart-title">当前在线构成</div>
            <DonutChart total={total} data={onlineDonut} height={156} centerText={String(total)} centerSub="在线" />
            <div className="wb-online__legend">
              <span>
                <i style={{ background: "#3b82f6" }} />
                WEB {formatCount(web)}
              </span>
              <span>
                <i style={{ background: "#10b981" }} />
                APP {formatCount(app)}
              </span>
            </div>
          </div>
          <div className="wb-online__chart wb-online__chart--donut">
            <div className="wb-online__chart-title">近 7 日端类型</div>
            <DonutChart
              total={login7dWeb + login7dApp}
              data={clientDonut}
              height={156}
              centerText={String(login7dWeb + login7dApp || login7d)}
              centerSub="登录"
            />
            <div className="wb-online__legend">
              <span>
                <i style={{ background: "#3b82f6" }} />
                WEB {formatCount(login7dWeb)}
              </span>
              <span>
                <i style={{ background: "#10b981" }} />
                APP {formatCount(login7dApp)}
              </span>
            </div>
          </div>
          <div className="wb-online__chart wb-online__chart--donut">
            <div className="wb-online__chart-title">近 7 日成功 / 失败</div>
            <DonutChart
              total={login7d + fail7d}
              data={resultDonut}
              height={156}
              centerText={`${failRate}%`}
              centerSub="失败率"
            />
            <div className="wb-online__legend">
              <span>
                <i style={{ background: "#22c55e" }} />
                成功 {formatCount(login7d)}
              </span>
              <span>
                <i style={{ background: "#f43f5e" }} />
                失败 {formatCount(fail7d)}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="wb-online__mid">
        <div className="wb-online__chart">
          <div className="wb-online__chart-head">
            <div>
              <div className="wb-online__chart-title">近 7 日 WEB / APP 堆叠</div>
              <p className="wb-online__chart-desc">看每日端侧贡献结构</p>
            </div>
          </div>
          <StackedClientChart web={webDayBuckets} app={appDayBuckets} height={220} />
        </div>
        <div className="wb-online__chart">
          <div className="wb-online__chart-head">
            <div>
              <div className="wb-online__chart-title">近 7 日星期分布</div>
              <p className="wb-online__chart-desc">雷达图看周内活跃节奏</p>
            </div>
          </div>
          {weekdayBuckets.length ? (
            <WeekdayRadarChart items={weekdayBuckets} height={220} />
          ) : (
            <div className="wb-empty">暂无星期分布</div>
          )}
        </div>
      </div>

      <div className="wb-online__charts wb-online__charts--hour">
        <div className="wb-online__chart">
          <div className="wb-online__chart-head">
            <div>
              <div className="wb-online__chart-title">近 7 日分时段登录热度</div>
              <p className="wb-online__chart-desc">颜色越深登录越多，黄针标注高峰时段</p>
            </div>
            <div className="wb-online__chart-kpi">
              <span>
                高峰 <strong>{peakHour}</strong>
              </span>
              <span>
                次数 <strong>{formatCount(peakHourCount)}</strong>
              </span>
            </div>
          </div>
          <PeakBarChart items={hourBuckets} height={210} peakName={peakHour === "—" ? undefined : peakHour} />
        </div>
      </div>

      <div className="wb-online__charts wb-online__charts--hour">
        <div className="wb-online__chart">
          <div className="wb-online__chart-head">
            <div>
              <div className="wb-online__chart-title">日 × 小时登录矩阵</div>
              <p className="wb-online__chart-desc">
                横轴为日期，纵轴为小时；格子颜色越深、数字越大表示该时段登录越多（右侧色阶：少 → 多）
              </p>
            </div>
          </div>
          {heatDays.length ? (
            <LoginHeatmap days={heatDays} cells={heatCells} height={300} />
          ) : (
            <div className="wb-empty">暂无热力数据</div>
          )}
        </div>
      </div>

      <div className="wb-online__charts wb-online__charts--hour">
        <div className="wb-online__chart">
          <div className="wb-online__chart-head">
            <div>
              <div className="wb-online__chart-title">登录环境分布</div>
              <p className="wb-online__chart-desc">
                合并浏览器、操作系统、登录地 TOP；横轴为环境项，纵轴为近 7 日登录次数，颜色区分类型
              </p>
            </div>
          </div>
          {browserBuckets.length || osBuckets.length || locationBuckets.length ? (
            <EnvDistBarChart
              browsers={browserBuckets}
              systems={osBuckets}
              locations={locationBuckets}
              height={280}
            />
          ) : (
            <div className="wb-empty">暂无环境分布数据</div>
          )}
        </div>
      </div>

      <div className="wb-online__bottom">
        <div className="wb-online__list-card">
          <div className="wb-online__chart-title">近 7 日活跃账号 TOP</div>
          {topUsers.length ? (
            <RankBars items={topUsers.map((item) => ({ name: item.name, value: item.value }))} unit=" 次" />
          ) : (
            <div className="wb-empty">暂无登录数据</div>
          )}
        </div>
        <div className="wb-online__list-card">
          <div className="wb-online__chart-title">最近成功登录</div>
          {recentLogins.length ? (
            <ul className="wb-online__recent">
              {recentLogins.map((item, index) => (
                <li key={`${item.userName}-${item.loginTime}-${index}`}>
                  <div className="min-w-0">
                    <strong>{item.userName || "—"}</strong>
                    <em>
                      {(item.clientType || "web").toUpperCase()} · {item.ipaddr || "—"}
                    </em>
                  </div>
                  <span>{item.loginTime || "—"}</span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="wb-empty">暂无登录记录</div>
          )}
        </div>
      </div>
    </article>
  )
})
