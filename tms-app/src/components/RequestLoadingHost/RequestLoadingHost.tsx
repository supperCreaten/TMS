import { ActivityIndicator, Modal, StyleSheet, Text, View } from "react-native"
import { useLoadingStore } from "../../store/loadingStore"
import { colors, radius, spacing, ms, s } from "../../theme"

/** 全局请求 Loading 遮罩（由 http.showLoading 控制） */
export function RequestLoadingHost() {
  const visible = useLoadingStore((s) => s.visible)

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.mask} pointerEvents="auto">
        <View style={styles.card}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.text}>加载中...</Text>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  mask: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.overlay,
  },
  card: {
    minWidth: s(120),
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    alignItems: "center",
    gap: spacing.md,
  },
  text: {
    fontSize: ms(13),
    color: colors.textSecondary,
  },
})
