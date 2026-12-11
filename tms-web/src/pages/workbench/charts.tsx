import { memo, useEffect, useMemo, useRef } from "react"
import * as echarts from "echarts/core"
import { BarChart, HeatmapChart, LineChart, PieChart, RadarChart } from "echarts/charts"
import {
  GridComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  RadarComponent,
  TooltipComponent,
  VisualMapComponent,
} from "echarts/components"
import { CanvasRenderer } from "echarts/renderers"
import type { RankItem } from "./types"

echarts.use([
  PieChart,
  BarChart,
  LineChart,
  HeatmapChart,
  RadarChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  MarkPointComponent,
  VisualMapComponent,
  RadarComponent,
  CanvasRenderer,
])

type NameValue = { name: string; value: number }
type HeatCell = { day: string; hour: number; value: number }
type DonutItem = { name: string; value: number; color: string }

type DonutProps = {
  total: number
  totalLabel?: string
  data: DonutItem[]
  height?: number
  centerText?: string
  centerSub?: string
}

const TOOLTIP_DARK = {
  backgroundColor: "rgba(15,23,42,0.92)",
  borderWidth: 0,
  textStyle: { color: "#fff", fontSize: 12 },
}

const DONUT_OPTION_BASE = {
  animationDuration: 420,
  tooltip: {
    trigger: "item" as const,
    ...TOOLTIP_DARK,
    formatter: "{b}<br/>{c}（{d}%）",
  },
}

function useChartHost() {
  const hostRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.EChartsType | null>(null)

  useEffect(() => {
    const el = hostRef.current
    if (!el) return
    const chart = echarts.init(el)
    chartRef.current = chart
    const onResize = () => chart.resize()
    window.addEventListener("resize", onResize)
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null
    ro?.observe(el)
    return () => {
      window.removeEventListener("resize", onResize)
      ro?.disconnect()
      chart.dispose()
      chartRef.current = null
    }
  }, [])

  return { hostRef, chartRef }
}

/** 环形图 */
export const DonutChart = memo(function DonutChart({
  total,
  totalLabel = "总量",
  data,
  height = 220,
  centerText,
  centerSub,
}: DonutProps) {
  const { hostRef, chartRef } = useChartHost()
  const title = centerText ?? String(total)
  const sub = centerSub ?? totalLabel

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.setOption(
      {
        ...DONUT_OPTION_BASE,
        series: [
          {
            type: "pie",
            radius: ["58%", "78%"],
            center: ["50%", "50%"],
            padAngle: 2,
            itemStyle: { borderRadius: 4, borderColor: "#fff", borderWidth: 2 },
            label: { show: false },
            labelLine: { show: false },
            emphasis: { scaleSize: 4 },
            data: data.map((d) => ({
              name: d.name,
              value: d.value,
              itemStyle: { color: d.color },
            })),
          },
        ],
      },
      { notMerge: false, lazyUpdate: true },
    )
  }, [chartRef, data])

  return (
    <div className="wb-donut" style={{ height }}>
      <div ref={hostRef} className="wb-donut__canvas" />
      <div className="wb-donut__center">
        <strong>{title}</strong>
        <span>{sub}</span>
      </div>
    </div>
  )
})

/** 成功 / 失败双线趋势 */
export const DualTrendChart = memo(function DualTrendChart({
  success,
  fail,
  height = 240,
}: {
  success: NameValue[]
  fail: NameValue[]
  height?: number
}) {
  const { hostRef, chartRef } = useChartHost()
  const labels = useMemo(() => success.map((item) => item.name), [success])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const successValues = success.map((item) => item.value)
    const failMap = new Map(fail.map((item) => [item.name, item.value]))
    const failValues = labels.map((name) => failMap.get(name) ?? 0)
    const avg =
      successValues.length > 0
        ? Math.round((successValues.reduce((sum, v) => sum + v, 0) / successValues.length) * 10) / 10
        : 0

    chart.setOption(
      {
        animationDuration: 480,
        color: ["#3b82f6", "#f43f5e"],
        legend: {
          top: 0,
          right: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: "#64748b", fontSize: 11 },
        },
        grid: { left: 52, right: 16, top: 40, bottom: 48 },
        tooltip: {
          trigger: "axis",
          ...TOOLTIP_DARK,
        },
        xAxis: {
          type: "category",
          name: "日期",
          nameLocation: "middle",
          nameGap: 28,
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          boundaryGap: false,
          data: labels,
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
          axisLabel: { color: "#94a3b8", fontSize: 11 },
        },
        yAxis: {
          type: "value",
          name: "登录次数",
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          minInterval: 1,
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
        },
        series: [
          {
            name: "成功",
            type: "line",
            data: successValues,
            smooth: 0.35,
            symbol: "circle",
            symbolSize: 6,
            lineStyle: { width: 2.5 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: "rgba(59,130,246,0.28)" },
                { offset: 1, color: "rgba(59,130,246,0.02)" },
              ]),
            },
            markLine: {
              silent: true,
              symbol: "none",
              label: { formatter: `日均 ${avg}`, color: "#64748b", fontSize: 10, position: "insideEndTop" },
              lineStyle: { color: "#94a3b8", type: "dashed", width: 1 },
              data: [{ yAxis: avg }],
            },
          },
          {
            name: "失败",
            type: "line",
            data: failValues,
            smooth: 0.35,
            symbol: "circle",
            symbolSize: 5,
            lineStyle: { width: 2 },
          },
        ],
      },
      { notMerge: true },
    )
  }, [chartRef, fail, labels, success])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** WEB / APP 按日堆叠柱 */
export const StackedClientChart = memo(function StackedClientChart({
  web,
  app,
  height = 220,
}: {
  web: NameValue[]
  app: NameValue[]
  height?: number
}) {
  const { hostRef, chartRef } = useChartHost()
  const labels = useMemo(() => web.map((item) => item.name), [web])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const appMap = new Map(app.map((item) => [item.name, item.value]))
    chart.setOption(
      {
        animationDuration: 480,
        color: ["#3b82f6", "#10b981"],
        legend: {
          top: 0,
          right: 0,
          icon: "roundRect",
          itemWidth: 10,
          itemHeight: 8,
          textStyle: { color: "#64748b", fontSize: 11 },
        },
        grid: { left: 52, right: 12, top: 40, bottom: 48 },
        tooltip: {
          trigger: "axis",
          ...TOOLTIP_DARK,
          axisPointer: { type: "shadow" },
        },
        xAxis: {
          type: "category",
          name: "日期",
          nameLocation: "middle",
          nameGap: 28,
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          data: labels,
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
          axisLabel: { color: "#94a3b8", fontSize: 11 },
        },
        yAxis: {
          type: "value",
          name: "登录次数",
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          minInterval: 1,
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
        },
        series: [
          {
            name: "WEB",
            type: "bar",
            stack: "client",
            barMaxWidth: 22,
            data: web.map((item) => item.value),
            itemStyle: { borderRadius: [0, 0, 0, 0] },
          },
          {
            name: "APP",
            type: "bar",
            stack: "client",
            barMaxWidth: 22,
            data: labels.map((name) => appMap.get(name) ?? 0),
            itemStyle: { borderRadius: [4, 4, 0, 0] },
          },
        ],
      },
      { notMerge: true },
    )
  }, [app, chartRef, labels, web])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** 分时段热度柱 */
export const PeakBarChart = memo(function PeakBarChart({
  items,
  height = 220,
  peakName,
  unit = "次",
}: {
  items: NameValue[]
  height?: number
  peakName?: string
  unit?: string
}) {
  const { hostRef, chartRef } = useChartHost()
  const max = useMemo(() => Math.max(...items.map((item) => item.value), 1), [items])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const peakIndex = (() => {
      if (!items.length) return -1
      if (peakName) {
        const matched = items.findIndex(
          (item) => item.name === peakName || item.name.startsWith(peakName) || peakName.startsWith(item.name),
        )
        if (matched >= 0) return matched
      }
      return items.reduce((best, item, index, arr) => (item.value > arr[best].value ? index : best), 0)
    })()

    chart.setOption(
      {
        animationDuration: 480,
        grid: { left: 52, right: 16, top: 36, bottom: 48 },
        tooltip: {
          trigger: "axis",
          ...TOOLTIP_DARK,
          axisPointer: { type: "shadow" },
          formatter: (params: Array<{ axisValueLabel: string; data: { value: number } }>) => {
            const row = params[0]
            if (!row) return ""
            return `时段：${row.axisValueLabel}<br/>登录次数：${row.data.value} ${unit}`
          },
        },
        xAxis: {
          type: "category",
          name: "时段",
          nameLocation: "middle",
          nameGap: 28,
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          data: items.map((item) => item.name),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
          axisLabel: {
            color: "#94a3b8",
            fontSize: 10,
            interval: items.length > 12 ? 2 : 0,
          },
        },
        yAxis: {
          type: "value",
          name: "登录次数",
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          minInterval: 1,
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
        },
        series: [
          {
            type: "bar",
            data: items.map((item, index) => {
              const ratio = item.value / max
              const isPeak = index === peakIndex && item.value > 0
              return {
                value: item.value,
                itemStyle: {
                  borderRadius: [5, 5, 0, 0],
                  color: isPeak
                    ? new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: "#f59e0b" },
                        { offset: 1, color: "#fbbf24" },
                      ])
                    : new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                        { offset: 0, color: `rgba(16,185,129,${0.35 + ratio * 0.65})` },
                        { offset: 1, color: `rgba(16,185,129,${0.12 + ratio * 0.35})` },
                      ]),
                },
              }
            }),
            barMaxWidth: 14,
            markPoint:
              peakIndex >= 0 && items[peakIndex]?.value > 0
                ? {
                    symbol: "pin",
                    symbolSize: 42,
                    label: { formatter: "峰", color: "#fff", fontSize: 10 },
                    itemStyle: { color: "#f59e0b" },
                    data: [{ name: "高峰", coord: [peakIndex, items[peakIndex].value] }],
                  }
                : undefined,
          },
        ],
      },
      { notMerge: true },
    )
  }, [chartRef, items, max, peakName, unit])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** 日 × 小时登录矩阵：完整填格，带坐标轴名称与色阶说明 */
export const LoginHeatmap = memo(function LoginHeatmap({
  days,
  cells,
  height = 280,
}: {
  days: string[]
  cells: HeatCell[]
  height?: number
}) {
  const { hostRef, chartRef } = useChartHost()
  // 自上而下 00 → 23，更接近作息阅读习惯
  const hourLabels = useMemo(
    () => Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, "0")}:00`),
    [],
  )

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return

    const valueMap = new Map<string, number>()
    for (const cell of cells) {
      valueMap.set(`${cell.day}-${cell.hour}`, cell.value)
    }

    // 补齐全部「日期 × 小时」格子，避免只有零星色块、看不出矩阵
    const data: Array<[number, number, number]> = []
    days.forEach((day, dayIdx) => {
      for (let hour = 0; hour < 24; hour++) {
        data.push([dayIdx, hour, valueMap.get(`${day}-${hour}`) ?? 0])
      }
    })
    const max = Math.max(...data.map((item) => item[2]), 1)

    chart.setOption(
      {
        animationDuration: 420,
        grid: { left: 72, right: 72, top: 28, bottom: 48 },
        tooltip: {
          ...TOOLTIP_DARK,
          formatter: (params: { value?: number[] }) => {
            const value = params.value
            if (!value) return ""
            const day = days[value[0]] ?? ""
            const hour = hourLabels[value[1]] ?? ""
            return `日期：${day}<br/>小时：${hour}<br/>登录次数：${value[2]}`
          },
        },
        xAxis: {
          type: "category",
          data: days,
          name: "日期",
          nameLocation: "middle",
          nameGap: 28,
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#cbd5e1" } },
          axisLabel: { color: "#64748b", fontSize: 11 },
          splitArea: { show: false },
          splitLine: { show: true, lineStyle: { color: "#f1f5f9" } },
        },
        yAxis: {
          type: "category",
          data: hourLabels,
          name: "小时",
          nameLocation: "end",
          nameGap: 10,
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          inverse: true,
          axisTick: { show: false },
          axisLine: { show: false },
          axisLabel: {
            color: "#64748b",
            fontSize: 10,
            interval: 2,
          },
          splitArea: { show: false },
          splitLine: { show: true, lineStyle: { color: "#f8fafc" } },
        },
        visualMap: {
          min: 0,
          max,
          calculable: false,
          orient: "vertical",
          right: 8,
          top: "middle",
          itemWidth: 10,
          itemHeight: 96,
          text: ["多", "少"],
          textGap: 6,
          textStyle: { color: "#64748b", fontSize: 11 },
          formatter: (value: number) => `${Math.round(Number(value))}次`,
          inRange: {
            color: ["#f8fafc", "#bbf7d0", "#34d399", "#059669", "#065f46"],
          },
        },
        series: [
          {
            type: "heatmap",
            data,
            label: {
              show: true,
              color: "#0f172a",
              fontSize: 10,
              formatter: (params: { value?: number[] }) => {
                const count = params.value?.[2] ?? 0
                return count > 0 ? String(count) : ""
              },
            },
            itemStyle: {
              borderColor: "#fff",
              borderWidth: 1,
            },
            emphasis: {
              itemStyle: { shadowBlur: 6, shadowColor: "rgba(15,23,42,0.18)" },
            },
          },
        ],
      },
      { notMerge: true },
    )
  }, [cells, chartRef, days, hourLabels])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** 星期雷达图 */
export const WeekdayRadarChart = memo(function WeekdayRadarChart({
  items,
  height = 220,
}: {
  items: NameValue[]
  height?: number
}) {
  const { hostRef, chartRef } = useChartHost()

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    const max = Math.max(...items.map((item) => item.value), 1)
    chart.setOption(
      {
        animationDuration: 480,
        tooltip: { ...TOOLTIP_DARK },
        radar: {
          indicator: items.map((item) => ({ name: item.name, max })),
          radius: "62%",
          splitNumber: 4,
          axisName: { color: "#64748b", fontSize: 11 },
          splitLine: { lineStyle: { color: "#e2e8f0" } },
          splitArea: {
            areaStyle: {
              color: ["rgba(248,250,252,0.9)", "rgba(241,245,249,0.7)"],
            },
          },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
        },
        series: [
          {
            type: "radar",
            data: [
              {
                value: items.map((item) => item.value),
                name: "登录量",
                areaStyle: { color: "rgba(99,102,241,0.22)" },
                lineStyle: { color: "#6366f1", width: 2 },
                itemStyle: { color: "#6366f1" },
              },
            ],
          },
        ],
      },
      { notMerge: true },
    )
  }, [chartRef, items])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** 浏览器 / 系统 / 登录地合并为一张柱状图 */
export const EnvDistBarChart = memo(function EnvDistBarChart({
  browsers,
  systems,
  locations,
  height = 280,
}: {
  browsers: NameValue[]
  systems: NameValue[]
  locations: NameValue[]
  height?: number
}) {
  const { hostRef, chartRef } = useChartHost()

  const rows = useMemo(() => {
    const list: Array<{ type: string; name: string; value: number; color: string }> = []
    for (const item of browsers) list.push({ type: "浏览器", name: item.name, value: item.value, color: "#3b82f6" })
    for (const item of systems) list.push({ type: "操作系统", name: item.name, value: item.value, color: "#8b5cf6" })
    for (const item of locations) list.push({ type: "登录地", name: item.name, value: item.value, color: "#0ea5e9" })
    return list
  }, [browsers, locations, systems])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return

    chart.setOption(
      {
        animationDuration: 420,
        legend: {
          top: 0,
          selectedMode: false,
          data: [
            { name: "浏览器", itemStyle: { color: "#3b82f6" } },
            { name: "操作系统", itemStyle: { color: "#8b5cf6" } },
            { name: "登录地", itemStyle: { color: "#0ea5e9" } },
          ],
          textStyle: { color: "#64748b", fontSize: 12 },
        },
        grid: { left: 52, right: 16, top: 42, bottom: 64 },
        tooltip: {
          trigger: "axis",
          ...TOOLTIP_DARK,
          axisPointer: { type: "shadow" },
          formatter: (
            params: Array<{ data?: { type?: string; name?: string; value?: number }; value: number }>,
          ) => {
            const row = params[0]?.data
            if (!row) return ""
            return `${row.type}<br/>${row.name}<br/>登录次数：${row.value}`
          },
        },
        xAxis: {
          type: "category",
          name: "环境项",
          nameLocation: "middle",
          nameGap: 42,
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          data: rows.map((row) => row.name),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
          axisLabel: {
            color: "#64748b",
            fontSize: 11,
            interval: 0,
            hideOverlap: true,
            formatter: (value: string) => (value.length > 10 ? `${value.slice(0, 10)}…` : value),
          },
        },
        yAxis: {
          type: "value",
          name: "登录次数",
          nameTextStyle: { color: "#475569", fontSize: 12, fontWeight: 600 },
          minInterval: 1,
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
        },
        series: [
          {
            // 图例占位，不参与绘制
            name: "浏览器",
            type: "bar",
            data: [],
            itemStyle: { color: "#3b82f6" },
          },
          {
            name: "操作系统",
            type: "bar",
            data: [],
            itemStyle: { color: "#8b5cf6" },
          },
          {
            name: "登录地",
            type: "bar",
            data: [],
            itemStyle: { color: "#0ea5e9" },
          },
          {
            name: "登录次数",
            type: "bar",
            data: rows.map((row) => ({
              value: row.value,
              type: row.type,
              name: row.name,
              itemStyle: { color: row.color, borderRadius: [6, 6, 0, 0] },
            })),
            barMaxWidth: 48,
            label: {
              show: true,
              position: "top",
              color: "#475569",
              fontSize: 11,
            },
          },
        ],
      },
      { notMerge: true },
    )
  }, [chartRef, rows])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** 简易柱状图：兼容其它面板 */
export const MiniBarChart = memo(function MiniBarChart({
  items,
  height = 180,
  color = "#3b82f6",
}: {
  items: NameValue[]
  height?: number
  color?: string
}) {
  const { hostRef, chartRef } = useChartHost()

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.setOption(
      {
        animationDuration: 360,
        grid: { left: 36, right: 12, top: 16, bottom: 28 },
        tooltip: {
          trigger: "axis",
          ...TOOLTIP_DARK,
        },
        xAxis: {
          type: "category",
          data: items.map((item) => item.name),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
          axisLabel: { color: "#94a3b8", fontSize: 10, interval: items.length > 12 ? 3 : 0 },
        },
        yAxis: {
          type: "value",
          minInterval: 1,
          splitLine: { lineStyle: { color: "#f1f5f9" } },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
        },
        series: [
          {
            type: "bar",
            data: items.map((item) => item.value),
            barMaxWidth: 18,
            itemStyle: { color, borderRadius: [4, 4, 0, 0] },
          },
        ],
      },
      { notMerge: true },
    )
  }, [chartRef, color, items])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

/** 近 N 日登录趋势：面积折线 + 均值参考线 */
export const TrendAreaChart = memo(function TrendAreaChart({
  items,
  height = 220,
  color = "#3b82f6",
  unit = "次",
}: {
  items: NameValue[]
  height?: number
  color?: string
  unit?: string
}) {
  const { hostRef, chartRef } = useChartHost()
  const values = useMemo(() => items.map((item) => item.value), [items])
  const avg = useMemo(() => {
    if (!values.length) return 0
    return Math.round((values.reduce((sum, v) => sum + v, 0) / values.length) * 10) / 10
  }, [values])

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.setOption(
      {
        animationDuration: 480,
        grid: { left: 40, right: 16, top: 28, bottom: 28 },
        tooltip: {
          trigger: "axis",
          ...TOOLTIP_DARK,
          formatter: (params: Array<{ axisValueLabel: string; data: number }>) => {
            const row = params[0]
            if (!row) return ""
            return `${row.axisValueLabel}<br/>登录 ${row.data} ${unit}`
          },
        },
        xAxis: {
          type: "category",
          boundaryGap: false,
          data: items.map((item) => item.name),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: "#e2e8f0" } },
          axisLabel: { color: "#94a3b8", fontSize: 11 },
        },
        yAxis: {
          type: "value",
          minInterval: 1,
          splitLine: { lineStyle: { color: "#f1f5f9", type: "dashed" } },
          axisLabel: { color: "#94a3b8", fontSize: 10 },
        },
        series: [
          {
            type: "line",
            data: values,
            smooth: 0.35,
            symbol: "circle",
            symbolSize: 7,
            showSymbol: values.length <= 10,
            lineStyle: { width: 2.5, color },
            itemStyle: { color, borderColor: "#fff", borderWidth: 2 },
            areaStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
                { offset: 0, color: `${color}55` },
                { offset: 1, color: `${color}08` },
              ]),
            },
            markLine: {
              silent: true,
              symbol: "none",
              label: {
                formatter: `均值 ${avg}`,
                color: "#64748b",
                fontSize: 10,
                position: "insideEndTop",
              },
              lineStyle: { color: "#94a3b8", type: "dashed", width: 1 },
              data: [{ yAxis: avg }],
            },
          },
        ],
      },
      { notMerge: true },
    )
  }, [avg, chartRef, color, items, unit, values])

  return <div ref={hostRef} style={{ width: "100%", height }} />
})

const RANK_COLORS = [
  "linear-gradient(90deg, #fb7185, #fda4af)",
  "linear-gradient(90deg, #fbbf24, #fde68a)",
  "linear-gradient(90deg, #34d399, #6ee7b7)",
  "linear-gradient(90deg, #a78bfa, #c4b5fd)",
  "linear-gradient(90deg, #94a3b8, #cbd5e1)",
  "linear-gradient(90deg, #64748b, #94a3b8)",
]

/** CSS 横向排名条 */
export const RankBars = memo(function RankBars({ items, unit = "" }: { items: RankItem[]; unit?: string }) {
  const max = Math.max(...items.map((i) => i.value), 1)
  return (
    <ul className="wb-rank-bars">
      {items.map((item, index) => (
        <li key={item.name}>
          <div className="wb-rank-bars__meta">
            <span className="wb-rank-bars__name" title={item.name}>
              {item.name}
            </span>
            <strong>
              {item.value}
              {unit}
            </strong>
          </div>
          <div className="wb-rank-bars__track">
            <span
              style={{
                width: `${Math.max(8, Math.round((item.value / max) * 100))}%`,
                background: RANK_COLORS[index % RANK_COLORS.length],
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
})
