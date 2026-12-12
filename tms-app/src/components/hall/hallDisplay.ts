import { HallCargoItem } from "../../api/hall"

const HALL_TRANSPORT_LABEL: Record<string, string> = {
  ftl: "整车",
  ltl: "零担",
  cold_chain: "冷链",
}

const HALL_SETTLE_LABEL: Record<string, string> = {
  arrival: "到付",
  receipt: "回单结",
  other: "其他",
}

/** 空值展示 */
export function hallText(value: unknown) {
  if (value == null || value === "") return "—"
  return `${value}`
}

/** 省市区完整：浙江 · 杭州 · 西湖（连续重复去重，避免「上海 · 上海 · 浦东」） */
export function hallRegionLine(list?: string[]) {
  if (!list?.length) return "—"
  const parts: string[] = []
  for (const x of list) {
    if (x == null || x === "") continue
    if (parts?.[parts.length - 1] === x) continue
    parts.push(x)
  }
  return parts.length > 0 ? parts.join(" · ") : "—"
}

/** 线路短文案：浙江 - 杭州 */
export function hallRouteLabel(list?: string[]) {
  if (!list?.length) return "—"
  const p = (list?.[0] ?? "").replace(/(壮族|回族|维吾尔)?自治区$|特别行政区$|省$|市$/, "")
  const c = (list?.[1] ?? "").replace(/市$/, "")
  if (p && c && p !== c) return `${p} - ${c}`
  return (c !== "" ? c : undefined) ?? (p !== "" ? p : undefined) ?? "—"
}

/** 重量：≥1000kg 转吨 */
export function hallWeightText(weight?: number | string) {
  if (weight == null || weight === "") return null
  const n = typeof weight === "number" ? weight : +weight
  if (n !== n) return `${weight}kg`
  if (n >= 1000) {
    const ton = n / 1000
    return `${ton % 1 === 0 ? ton : ton.toFixed(1)}吨`
  }
  return `${n}kg`
}

/** 报价 */
export function hallQuoteText(quote?: number | string) {
  if (quote == null || quote === "") return "议价"
  return `${quote} 元/趟`
}

/** 装货时间：3月10日上午10:00装货 */
export function hallLoadText(loadTime?: string) {
  if (!loadTime) return "装货时间待定"
  const d = new Date(loadTime.replace(/-/g, "/"))
  if (d.getTime() !== d.getTime()) return `${loadTime}装货`
  const period = d.getHours() < 12 ? "上午" : "下午"
  const hh = `${d.getHours()}`.padStart(2, "0")
  const mm = `${d.getMinutes()}`.padStart(2, "0")
  return `${d.getMonth() + 1}月${d.getDate()}日${period}${hh}:${mm}装货`
}

/** 首个货名；多货时「货名 等N」（N=总数-1） */
export function hallCargoTitle(item?: Pick<HallCargoItem, "cargoName" | "cargoCount" | "cargoList">) {
  const count = item?.cargoCount ?? item?.cargoList?.length ?? 0
  const name = item?.cargoName ?? item?.cargoList?.[0]?.cargoName ?? "货物"
  return count > 1 ? `${name} 等${count - 1}个货物` : name
}

export function hallTransportLabel(item?: Pick<HallCargoItem, "transportType" | "transportTypeText">) {
  return item?.transportTypeText ?? HALL_TRANSPORT_LABEL[item?.transportType ?? ""] ?? "货源"
}

export function hallSettleLabel(settleType?: string) {
  if (!settleType) return "—"
  return HALL_SETTLE_LABEL[settleType] ?? settleType
}
