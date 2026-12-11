import { memo, useEffect, useRef } from "react"
import * as echarts from "echarts/core"
import { PieChart } from "echarts/charts"
import { TooltipComponent } from "echarts/components"
import { CanvasRenderer } from "echarts/renderers"
import type { RankItem } from "./types"

echarts.use([PieChart, TooltipComponent, CanvasRenderer])

type DonutItem = { name: string; value: number; color: string }

type DonutProps = {
  total: number
  totalLabel?: string
  data: DonutItem[]
  height?: number
  centerText?: string
  centerSub?: string
}

const DONUT_OPTION_BASE = {
  animationDuration: 360,
  tooltip: {
    trigger: "item" as const,
    backgroundColor: "rgba(15,23,42,0.92)",
    borderWidth: 0,
    textStyle: { color: "#fff", fontSize: 12 },
    formatter: "{b}<br/>{c}（{d}%）",
  },
}

/** 环形图：实例复用，仅 setOption 更新，中心文案 HTML 叠加 */
export const DonutChart = memo(function DonutChart({
  total,
  totalLabel = "总量",
  data,
  height = 220,
  centerText,
  centerSub,
}: DonutProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const chartRef = useRef<echarts.EChartsType | null>(null)
  const title = centerText ?? String(total)
  const sub = centerSub ?? totalLabel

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

  useEffect(() => {
    const chart = chartRef.current
    if (!chart) return
    chart.setOption(
      {
        ...DONUT_OPTION_BASE,
        series: [
          {
            type: "pie",
            radius: ["62%", "82%"],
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
  }, [data])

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
