import { Ionicons } from "@expo/vector-icons"
import { Pressable, StyleSheet, Text, View } from "react-native"
import { colors, spacing, s, ms } from "../../theme"

export function DetailField({
  icon,
  label,
  value,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  value: string
  onPress?: () => void
}) {
  const empty = value === "—"
  const content = (
    <>
      <View style={styles.icon}>
        <Ionicons name={icon} size={s(16)} color={colors.primary} />
      </View>
      <View style={styles.body}>
        <Text style={styles.label}>{label}</Text>
        <Text style={[styles.value, empty && styles.empty]}>{value}</Text>
      </View>
      {onPress && !empty ? (
        <Ionicons name="chevron-forward" size={s(16)} color={colors.textMuted} />
      ) : null}
    </>
  )

  if (onPress && !empty) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
        {content}
      </Pressable>
    )
  }

  return <View style={styles.row}>{content}</View>
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    paddingVertical: 4,
  },
  pressed: { opacity: 0.7 },
  icon: {
    width: s(28),
    height: s(28),
    borderRadius: s(8),
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, minWidth: 0 },
  label: { fontSize: ms(12), color: colors.textMuted },
  value: { marginTop: 2, fontSize: ms(14), color: colors.text, lineHeight: ms(20) },
  empty: { color: colors.textMuted },
})
