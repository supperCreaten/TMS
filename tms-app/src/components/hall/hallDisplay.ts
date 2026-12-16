import { HallCargoItem } from "../../api/hall"
import {
  cargoTitle,
  displayText,
  loadTimeText,
  quoteText,
  regionLine,
  routeLabel,
  settleLabel,
  transportLabel,
  weightText,
} from "../detail/detailDisplay"

/** @deprecated 兼容旧调用，优先用 detailDisplay */
export const hallText = displayText
export const hallRegionLine = regionLine
export const hallRouteLabel = routeLabel
export const hallWeightText = weightText
export const hallQuoteText = quoteText
export const hallLoadText = loadTimeText
export const hallSettleLabel = settleLabel

export function hallCargoTitle(item?: Pick<HallCargoItem, "cargoName" | "cargoCount" | "cargoList">) {
  return cargoTitle(item)
}

export function hallTransportLabel(item?: Pick<HallCargoItem, "transportType" | "transportTypeText">) {
  const label = transportLabel(item?.transportType, item?.transportTypeText)
  return label === "—" ? "货源" : label
}
