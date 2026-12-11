import { ActivityIndicator, StyleSheet, Text, View } from "react-native"
import { colors, spacing, ms } from "../../theme"

type Props = {
  loadingMore?: boolean
  hasMore?: boolean
  listLength?: number
}

/** 列表触底：加载中… / 没有更多了 */
export function ListLoadFooter({ loadingMore, hasMore = true, listLength = 0 }: Props) {
  if (listLength <= 0) return null
  if (loadingMore) {
    return (
      <View style={styles.wrap}>
        <ActivityIndicator size="small" color={colors.primary} />
        <Text style={styles.text}>加载中…</Text>
      </View>
    )
  }
  if (!hasMore) {
    return (
      <View style={styles.wrap}>
        <Text style={styles.text}>没有更多了</Text>
      </View>
    )
  }
  return null
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing.lg,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    flexDirection: "row",
  },
  text: {
    fontSize: ms(12),
    color: colors.textMuted,
  },
})
