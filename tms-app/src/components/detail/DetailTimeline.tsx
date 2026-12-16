import { StyleSheet, Text, View } from "react-native"
import { colors, spacing, s, ms } from "../../theme"

export type DetailTimelineItem = {
  label: string
  value: string
  done?: boolean
}

export function DetailTimeline({ items }: { items: DetailTimelineItem[] }) {
  return (
    <View style={styles.wrap}>
      {items.map((item) => {
        const done = item.done ?? (item.value !== "—")
        return (
          <View key={item.label} style={styles.item}>
            <View style={[styles.dot, done && styles.dotDone]} />
            <View style={styles.body}>
              <Text style={styles.label}>{item.label}</Text>
              <Text style={[styles.value, !done && styles.empty]}>{item.value}</Text>
            </View>
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.md,
    paddingLeft: s(4),
  },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.md,
  },
  dot: {
    width: s(10),
    height: s(10),
    borderRadius: s(5),
    marginTop: s(5),
    backgroundColor: colors.border,
  },
  dotDone: {
    backgroundColor: colors.primary,
  },
  body: { flex: 1 },
  label: {
    fontSize: ms(13),
    color: colors.textSecondary,
    fontWeight: "600",
  },
  value: {
    marginTop: s(4),
    fontSize: ms(14),
    color: colors.text,
  },
  empty: {
    color: colors.textMuted,
  },
})
