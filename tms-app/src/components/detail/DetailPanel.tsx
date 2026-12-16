import { ReactNode } from "react"
import { StyleSheet, Text, View, ViewStyle } from "react-native"
import { colors, radius, spacing, ms } from "../../theme"

export function DetailPanel({
  title,
  children,
  style,
}: {
  title: string
  children: ReactNode
  style?: ViewStyle
}) {
  return (
    <View style={[styles.panel, style]}>
      <Text style={styles.title}>{title}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  title: {
    fontSize: ms(15),
    fontWeight: "700",
    color: colors.text,
    marginBottom: spacing.xs,
  },
})
