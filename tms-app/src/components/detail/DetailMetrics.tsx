import { StyleSheet, Text, View } from "react-native"
import { colors, radius, spacing, ms } from "../../theme"

export type DetailMetricItem = {
  label: string
  value: string
}

export function DetailMetrics({ items }: { items: DetailMetricItem[] }) {
  return (
    <View style={styles.wrap}>
      {items.map((item) => (
        <View key={item.label} style={styles.item}>
          <Text style={styles.label}>{item.label}</Text>
          <Text style={styles.value} numberOfLines={2}>
            {item.value}
          </Text>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  item: {
    width: "47%",
    flexGrow: 1,
    backgroundColor: colors.backgroundSoft,
    borderRadius: radius.sm,
    padding: spacing.sm,
  },
  label: { fontSize: ms(11), color: colors.textMuted, marginBottom: 4 },
  value: { fontSize: ms(14), fontWeight: "600", color: colors.text },
})
