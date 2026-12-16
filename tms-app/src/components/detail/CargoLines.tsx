import { StyleSheet, Text, View } from "react-native"
import { colors, radius, spacing, ms } from "../../theme"
import { cargoTitle, displayText, weightText } from "./detailDisplay"

export type CargoLineItem = {
  cargoId?: number | string
  cargoName?: string
  cargoType?: string
  cargoTypeText?: string
  quantity?: number | string
  unit?: string
  unitText?: string
  weight?: number | string
  reqVehicleType?: string
  reqVehicleLength?: string
}

export function CargoLines({
  cargoList,
  summaryName,
  totalQuantity,
  totalWeight,
}: {
  cargoList?: CargoLineItem[]
  summaryName?: string
  totalQuantity?: number | string
  totalWeight?: number | string
}) {
  const list = cargoList ?? []
  const summaryWeight = weightText(totalWeight) ?? "—"
  const title = cargoTitle({
    cargoName: summaryName,
    cargoCount: list.length || (summaryName ? 1 : 0),
    cargoList: list,
  })

  return (
    <View style={styles.wrap}>
      <Text style={styles.summary}>
        {title}
        {totalQuantity != null && totalQuantity !== "" ? `  ·  共${totalQuantity}` : ""}
        {summaryWeight !== "—" ? `  ·  ${summaryWeight}` : ""}
      </Text>
      {list.length === 0 ? (
        summaryName ? (
          <View style={styles.card}>
            <Text style={styles.lineTitle} numberOfLines={1}>
              {summaryName}
            </Text>
            <View style={styles.grid}>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>数量</Text>
                <Text style={styles.cellValue} numberOfLines={1}>
                  {displayText(totalQuantity)}
                </Text>
              </View>
              <View style={styles.cell}>
                <Text style={styles.cellLabel}>重量</Text>
                <Text style={styles.cellValue} numberOfLines={1}>
                  {summaryWeight}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <Text style={styles.empty}>暂无货物明细</Text>
        )
      ) : (
        list.map((cargo, index) => {
          const qty =
            cargo?.quantity != null
              ? `${cargo.quantity}${cargo.unitText ?? cargo.unit ?? ""}`
              : "—"
          const weight = cargo?.weight != null ? `${cargo.weight}kg` : "—"
          const typeText = displayText(cargo?.cargoTypeText ?? cargo?.cargoType)
          return (
            <View key={`${cargo?.cargoId ?? index}`} style={styles.card}>
              <Text style={styles.lineTitle} numberOfLines={1}>
                {cargo?.cargoName ?? `货物${index + 1}`}
              </Text>
              <View style={styles.grid}>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>类型</Text>
                  <Text style={styles.cellValue} numberOfLines={1}>
                    {typeText}
                  </Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>数量</Text>
                  <Text style={styles.cellValue} numberOfLines={1}>
                    {qty}
                  </Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>重量</Text>
                  <Text style={styles.cellValue} numberOfLines={1}>
                    {weight}
                  </Text>
                </View>
                <View style={styles.cell}>
                  <Text style={styles.cellLabel}>车型</Text>
                  <Text style={styles.cellValue} numberOfLines={1}>
                    {cargo?.reqVehicleType ?? "—"}
                  </Text>
                </View>
              </View>
              {cargo?.reqVehicleLength ? (
                <Text style={styles.length}>车长 {cargo.reqVehicleLength}</Text>
              ) : null}
            </View>
          )
        })
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  summary: {
    fontSize: ms(13),
    color: colors.textSecondary,
    marginBottom: spacing.xs,
  },
  empty: { fontSize: ms(13), color: colors.textMuted, paddingVertical: spacing.sm },
  card: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.backgroundSoft,
    gap: spacing.sm,
  },
  lineTitle: { fontSize: ms(15), fontWeight: "700", color: colors.text },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  cell: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
  cellLabel: { fontSize: ms(11), color: colors.textMuted, marginBottom: 2 },
  cellValue: { fontSize: ms(13), fontWeight: "600", color: colors.text },
  length: { fontSize: ms(12), color: colors.textSecondary },
})
